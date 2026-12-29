/**
 * Sign-in for the on-map forms (Nov 5). The + menu's forms can be sent straight from the map, without the
 * Google Form step, once the person has signed in one of two ways:
 *  - "Sign in with Google" (top right, or in the form): the site gets a Google ID token, and this script checks
 *    it with Google (tokeninfo) against the script property GOOGLE_CLIENT_ID.
 *  - "Confirm with email" (for Yahoo, Hotmail, …): the site sends the email and the filled-in form. If the email
 *    is on the Editors tab (or ADMIN_EMAILS), it gets a one-time link that works for 15 minutes. The link opens
 *    the map, which asks the person to press "Log in" (so email link scanners can't use it up); that signs them in
 *    and sends the waiting form. A new group (Dec 14) always gets a link, on file or not, so it is sent signed in.
 *    Any other form from an email that isn't on file gets no email: it goes to Needs Review,
 *    marked as unconfirmed. The site always shows the same neutral message, so nobody can use it to find out
 *    whose email is on file.
 * Either way the person stays signed in for 30 days: a session token signed with the script property
 * SESSION_SECRET (made automatically). Delete SESSION_SECRET to sign everyone out.
 *
 * Every submission still goes through processSubmission_ (Code.gs): the same access check against the Editors
 * tab (point person of the group picked in the form), Needs Review, Change Log and emails as the Google Forms.
 * Removing someone from Editors takes away their access straight away, even if they are still signed in.
 *
 * Paste this file next to Code.gs and Confirm.gs in Apps Script (+ → Script → "SignIn"), then deploy a new version.
 */

var SIGNIN_ACTIONS = ['google', 'emailLink', 'login', 'submitForm', 'feedback'];
var FEEDBACK_PER_HOUR = 60; // notes from the map's Feedback button, all senders together
var SESSION_DAYS = 30;
var LOGIN_LINK_MINUTES = 15;
var LOGIN_LINKS_PER_EMAIL = 3; // per 15 minutes, so the form can't be used to flood someone's inbox
var LOGIN_PREFIX = 'LOGIN_';
var UNCONFIRMED_PER_HOUR = 20; // forms from emails that aren't on file (see sendLoginLink_)
var NEW_GROUP_LINKS_PER_HOUR = 20; // confirm links for new groups from emails that aren't on file, all senders together
var FORM_KINDS = ['org', 'event', 'project', 'action'];

/** Where login links point: the map's home page (override with the script property SITE_URL). */
function siteUrl_() {
  var url = PropertiesService.getScriptProperties().getProperty('SITE_URL') || confirmPageUrl_().replace(/confirm\.html.*$/, '');
  return url.replace(/\/?$/, '/');
}

/** doPost for the sign-in actions. b is the parsed JSON body. */
function signInPost_(action, b) {
  if (action === 'google') return googleSignIn_(String(b.credential || ''));
  if (action === 'emailLink') return sendLoginLink_(b);
  if (action === 'login') return redeemLogin_(String(b.token || ''));
  if (action === 'feedback') return mapFeedback_(b);
  return submitSignedIn_(b);
}

// ---------------------------------------------------------------- sessions (30 days)

function sessionSecret_() {
  var p = PropertiesService.getScriptProperties();
  var s = p.getProperty('SESSION_SECRET');
  if (!s) {
    s = newToken_() + newToken_();
    p.setProperty('SESSION_SECRET', s);
  }
  return s;
}
function b64_(s) { return Utilities.base64EncodeWebSafe(s).replace(/=+$/, ''); }
function unb64_(s) {
  var padded = s + '===='.slice(0, (4 - (s.length % 4)) % 4);
  return Utilities.newBlob(Utilities.base64DecodeWebSafe(padded)).getDataAsString();
}
function signature_(payload) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(payload, sessionSecret_())).replace(/=+$/, '');
}
/** Compares two strings in time that doesn't depend on where they differ. */
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** A signed session token: base64url(JSON {e: email, x: expiry ms, h: how}) + "." + HMAC. */
function makeSession_(email, how) {
  var exp = Date.now() + SESSION_DAYS * 864e5;
  var payload = b64_(JSON.stringify({ e: email, x: exp, h: how }));
  return { ok: true, session: payload + '.' + signature_(payload), email: email, expires: new Date(exp).toISOString(), how: how };
}

/** The session's email, or null when the token is missing, altered or expired. */
function readSession_(token) {
  var m = /^([A-Za-z0-9_-]{10,800})\.([A-Za-z0-9_-]{20,100})$/.exec(String(token || ''));
  if (!m || !sameText_(signature_(m[1]), m[2])) return null;
  var p;
  try { p = JSON.parse(unb64_(m[1])); } catch (e) { return null; }
  if (!p || typeof p.e !== 'string' || !/@/.test(p.e) || !(Number(p.x) > Date.now())) return null;
  return { email: p.e, expires: Number(p.x), how: String(p.h || '') };
}

// ---------------------------------------------------------------- Google sign-in

/** Checks a Google ID token (from the site's "Sign in with Google" button) and starts a session. */
function googleSignIn_(credential) {
  var clientId = String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || '').trim();
  if (!clientId) return { ok: false, error: 'Google sign-in isn\'t set up yet. Please use "Confirm with email" instead.' };
  if (!/^[A-Za-z0-9_.-]{100,4096}$/.test(credential)) return { ok: false, error: 'Google sign-in didn\'t work. Please try again.' };
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(credential), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return { ok: false, error: 'Google sign-in didn\'t work. Please try again.' };
  var info;
  try { info = JSON.parse(res.getContentText()); } catch (e) { info = null; }
  var email = info ? String(info.email || '').trim().toLowerCase() : '';
  var good = info && info.aud === clientId && /^(https:\/\/)?accounts\.google\.com$/.test(String(info.iss)) &&
    String(info.email_verified) === 'true' && Number(info.exp) * 1000 > Date.now() && /@/.test(email);
  if (!good) return { ok: false, error: 'Google sign-in didn\'t work. Please try again.' };
  return makeSession_(email, 'google');
}

// ---------------------------------------------------------------- "Confirm with email" (login links)

function validEmail_(email) { return /^[^\s@<>()",;]+@[^\s@<>()",;]+\.[a-z]{2,}$/i.test(email) && email.length <= 200; }

/**
 * Only real question titles (Q in Code.gs) of the right form get through, as text or lists of text, so nothing
 * from the site can set the script's own internal fields. Returns null when the form can't be used.
 */
function cleanForm_(kind, answers) {
  if (FORM_KINDS.indexOf(kind) === -1 || !answers || typeof answers !== 'object' || Array.isArray(answers)) return null;
  var titles = {};
  Object.keys(Q).forEach(function (k) { if (typeof Q[k] === 'string') titles[Q[k]] = true; });
  var out = {}, size = 0;
  for (var key in answers) {
    if (!Object.prototype.hasOwnProperty.call(answers, key) || !titles[key]) continue;
    var v = answers[key];
    if (Array.isArray(v)) {
      v = v.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, 200).map(function (x) { return x.trim().slice(0, 500); });
      if (!v.length) continue;
    } else if (typeof v === 'string') {
      v = v.trim().slice(0, 10000);
      if (!v) continue;
    } else continue;
    out[key] = v;
    size += JSON.stringify(v).length;
  }
  var which = { org: Q.whichOrg, event: Q.whichEvent, project: Q.whichProject, action: Q.whichAction }[kind];
  if (!out[which] || size > 60000) return null;
  return out;
}

/** The login-link email (Nathan, Nov 7). Uses the person's first name and the groups they're point person for
 *  (Editors tab), with plain fallbacks when either is missing. Signed with MAIL_NAME when it's set. */
function loginEmailBody_(email, t, url, form) {
  var name = '';
  var orgIds = [], coalIds = [];
  (t.editors || []).forEach(function (r) {
    if (String(r.email || '').trim().toLowerCase() !== email || isPending_(r)) return;
    if (!name) name = String(r.name || '').trim().split(/\s+/)[0] || '';
    list_(r.org_ids).forEach(function (id) { if (id !== '*' && orgIds.indexOf(id) === -1) orgIds.push(id); });
    list_(r.coalition_ids).forEach(function (id) { if (id !== '*' && coalIds.indexOf(id) === -1) coalIds.push(id); });
  });
  var groups = [];
  orgIds.forEach(function (id) { var o = (t.orgs || []).filter(function (x) { return String(x.id) === id; })[0]; if (o && str_(o.name)) groups.push(str_(o.name)); });
  coalIds.forEach(function (id) { var c = (t.coalitions || []).filter(function (x) { return String(x.id) === id; })[0]; if (c && str_(c.name)) groups.push(str_(c.name)); });
  var who = groups.length === 0 ? '' : groups.length === 1 ? groups[0]
    : groups.slice(0, -1).join(', ') + ' and ' + groups[groups.length - 1]; // every group they can edit (Nathan, Nov 7)
  var possessive = function (g) { return /s$/i.test(g) ? g + '\u2019' : g + '\u2019s'; };
  var signOff = String(PropertiesService.getScriptProperties().getProperty('MAIL_NAME') || '').trim() || (REGION.title + ' Team');
  if (!/^the /i.test(signOff)) signOff = 'The ' + signOff;
  var thanks = groups.length === 0 ? 'Thank you for being part of the map.'
    : groups.length === 1 ? 'Thank you for being ' + possessive(who) + ' point person.'
    : 'Thank you for being the point person for ' + who + '.';
  return 'Hi ' + (name || 'there') + ',\n\n' +
    (who ? 'Here\u2019s your personal login link to update ' + who + ' on the ' + REGION.title + ':'
         : 'Here\u2019s your personal login link for the ' + REGION.title + ':') + '\n' + url + '\n\n' +
    'Tap it, then press \u201cLog in\u201d within ' + LOGIN_LINK_MINUTES + ' minutes. You\u2019ll stay logged in on this device for ' + SESSION_DAYS + ' days.' +
    (form ? ' Your changes to \u201c' + FORM_NAMES[form.kind] + '\u201d are sent when you log in.' : '') + '\n\n' +
    'This link is just for you, so please keep it private. You can invite additional teammates as point people when you update your ' + (groups.length > 1 ? 'groups\u2019' : 'group\u2019s') + ' information.\n\n' +
    (groups.length !== 1 ? 'Thank you for building this map with us.' // several groups or none (Nathan, Nov 7)
      : thanks + (groups.length ? ' We\u2019re glad to be building this map with you.' : ' We\u2019re glad to be building it with you.')) + '\n\n' +
    'Didn\u2019t ask for this? You can ignore this email; nothing changes.\n\n' +
    'In solidarity and gratitude,\n' + signOff;
}

/** Sends a login link (with the filled-in form waiting for it) to an email that's on file. */
function sendLoginLink_(b) {
  var email = String(b.email || '').trim().toLowerCase();
  if (!validEmail_(email)) return { ok: false, error: 'Please enter a valid email address.' };
  var form = null;
  if (b.kind) {
    var a = cleanForm_(String(b.kind), b.answers);
    if (!a) return { ok: false, error: 'That form could not be read. Please reload the page and try again.' };
    form = { kind: String(b.kind), answers: a };
  }
  // A new group: everyone gets a link (on file or not), so the reply says so and still shows nobody whose email is on file.
  var newGroup = !!form && form.kind === 'org' && form.answers[Q.whichOrg] === NEW_ORG;
  var neutral = newGroup
    ? 'Sent. Check ' + email + ' for a link (look in Junk too). Open it within ' + LOGIN_LINK_MINUTES + ' minutes and press \u201cLog in\u201d to publish your new group for the map team to review.'
    : form
    ? 'Thanks. If ' + email + ' belongs to a point person for this group, we\'ve emailed a link to log in and send your changes. ' +
      'It works for ' + LOGIN_LINK_MINUTES + ' minutes (check Junk or Spam too). If it doesn\'t, the map team will check your changes.'
    : 'Thanks. If ' + email + ' belongs to a point person, we\'ve emailed a link to log in. It works for ' + LOGIN_LINK_MINUTES +
      ' minutes (check Junk or Spam too).';
  return withScriptLock_(function () {
    var cache = CacheService.getScriptCache();
    var rateKey = 'LOGINRATE_' + email;
    var sent = Number(cache.get(rateKey) || 0);
    if (sent >= LOGIN_LINKS_PER_EMAIL) {
      return { ok: false, error: 'We\'ve already sent a few links to that address. Please check your email (and Junk), or try again in ' + LOGIN_LINK_MINUTES + ' minutes.' };
    }
    cache.put(rateKey, String(sent + 1), LOGIN_LINK_MINUTES * 60);
    var t = readAll_();
    var known = permissionsFor_(email, t.editors).known;
    if (known || newGroup) {
      if (!known) {
        // Dec 14 (Nathan: "Require log in before submitting"): a new group from an email that isn't on file gets a
        // link too, so it reaches Needs Review signed in with a confirmed email (never "NO EMAIL"). The email holds
        // none of the form's words, so nobody can use it to send their own text to someone else's inbox.
        var links = Number(cache.get('NEW_GROUP_HOUR') || 0);
        if (links >= NEW_GROUP_LINKS_PER_HOUR) {
          var google = String(PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || '').trim();
          return { ok: false, error: 'We can\'t send more links right now. Please try again in an hour' + (google ? ', or sign in with Google.' : '.') };
        }
        cache.put('NEW_GROUP_HOUR', String(links + 1), 3600);
      }
      var token = newToken_();
      cache.put(LOGIN_PREFIX + token, JSON.stringify({ email: email, form: form, exp: Date.now() + LOGIN_LINK_MINUTES * 60000 }), LOGIN_LINK_MINUTES * 60);
      var url = siteUrl_() + '?login=' + token;
      logChange_(email, 'Sign-in', newGroup ? 'new group link sent' : 'login link sent', '', 'sign-in', '', '', form ? 'waiting to send: ' + FORM_NAMES[form.kind] : '');
      try {
        // Wording chosen by the team (Nov 6–7): personal (first name, group names), thanks near the end.
        if (newGroup) sendMail_(email, NEW_GROUP_SUBJECT_, newGroupEmailBody_(url));
        else sendMail_(email, 'Your personal login link for the ' + REGION.title, loginEmailBody_(email, t, url, form));
      } catch (e) {
        return { ok: false, error: 'We couldn\'t send the email right now. Please try again later' + (newGroup ? '.' : ', or use the Google Form.') };
      }
      if (newGroup) newGroupTeamAlert_(email, form.answers, known);
    } else if (form) {
      // Not on file: no email (nobody has shown this address is theirs). The form waits in Needs Review with no
      // email attached, so it is never applied automatically for someone else's address; the team sees the typed one.
      // Anyone can send these, so at most UNCONFIRMED_PER_HOUR an hour reach Needs Review (and the admins' inbox).
      var held = Number(cache.get('UNCONFIRMED_HOUR') || 0);
      if (held < UNCONFIRMED_PER_HOUR) {
        cache.put('UNCONFIRMED_HOUR', String(held + 1), 3600);
        NOTE_ = 'typed email (not confirmed): ' + email;
        VIA_ = 'email not confirmed';
        TYPED_EMAIL_ = email;
        try { processSubmission_(form.kind, form.answers, '', null); } finally { NOTE_ = ''; VIA_ = ''; TYPED_EMAIL_ = ''; }
      }
    }
    return newGroup ? { ok: true, message: neutral, newGroup: true } : { ok: true, message: neutral };
  });
}

var NEW_GROUP_SUBJECT_ = 'Confirm your email for the ' + REGION.stateCode + ' climate map';

/** The email a new group's link comes in (Dec 14). No words from the form, so it can't carry anyone else's text. */
function newGroupEmailBody_(url) {
  var signOff = String(PropertiesService.getScriptProperties().getProperty('MAIL_NAME') || '').trim() || (REGION.title + ' Team');
  if (!/^the /i.test(signOff)) signOff = 'The ' + signOff;
  var map = 'the ' + REGION.stateCode + ' climate map';
  return 'Hi there,\n\n' +
    'Please confirm your email so our team can review the group you added to ' + map + '. Open this link and press \u201cLog in\u201d within ' + LOGIN_LINK_MINUTES + ' minutes:\n' +
    url + '\n\n' +
    'Once we approve it, your group will appear on the map, and you can update its information anytime. Thank you for adding it!\n\n' +
    'If you didn\u2019t request this, you can ignore this email. Nothing will be added to the map.\n\n' +
    'In solidarity and gratitude,\n' + signOff;
}

/** The "Log in" button on the page a login link opens: one use, then gone. */
function redeemLogin_(token) {
  if (!/^[0-9a-f]{32}$/.test(token)) return { ok: false, error: loginExpired_() };
  return withScriptLock_(function () {
    var cache = CacheService.getScriptCache();
    var raw = cache.get(LOGIN_PREFIX + token);
    if (!raw) return { ok: false, error: loginExpired_() };
    cache.remove(LOGIN_PREFIX + token);
    var v;
    try { v = JSON.parse(raw); } catch (e) { return { ok: false, error: loginExpired_() }; }
    if (!(v.exp > Date.now())) return { ok: false, error: loginExpired_() };
    var out = makeSession_(v.email, 'email');
    if (v.form) out.result = submitAs_(v.email, v.form.kind, v.form.answers, 'email link');
    return out;
  });
}
function loginExpired_() {
  return 'This login link has expired or was already used. Links work for ' + LOGIN_LINK_MINUTES + ' minutes: go back to the map and ask for a new one.';
}

// ---------------------------------------------------------------- sending a form while signed in

function submitSignedIn_(b) {
  var s = readSession_(b.session);
  if (!s) return { ok: false, signedOut: true, error: 'Your sign-in has expired. Please sign in again; your answers are still here.' };
  var kind = String(b.kind || '');
  var a = cleanForm_(kind, b.answers);
  if (!a) return { ok: false, error: 'That form could not be read. Please reload the page and try again.' };
  return withScriptLock_(function () {
    var out = submitAs_(s.email, kind, a, s.how === 'google' ? 'Google sign-in' : 'email sign-in');
    out.ok = true;
    return out;
  });
}

/** Runs the same checks and saving as a Google Form submission, and says what happened, for the site to show. */
function submitAs_(email, kind, a, via) {
  OUTCOME_ = { queued: '' };
  VIA_ = via;
  var queued = '';
  try {
    processSubmission_(kind, a, email, null);
  } finally {
    queued = OUTCOME_.queued || '';
    OUTCOME_ = null;
    VIA_ = '';
  }
  if (!queued) return { status: 'live', message: 'Saved. It shows on the map within a few minutes (reload the page to see it).' };
  // Confirm 2 (Nathan, Dec 17): what a new group sees once its email is confirmed and it waits for the team.
  if (kind === 'org' && a[Q.whichOrg] === NEW_ORG) {
    var groupName = String(str_(a[Q.orgName]) || '').replace(/\s+/g, ' ').slice(0, 120) || 'your group';
    return { status: 'review', newGroup: true, message: 'Thanks for updating the map! A member of our team reviews each new group before it goes on the map. We\'ll send you an email when ' + groupName + ' has been approved.' };
  }
  if (/^UNAUTHORIZED/.test(queued)) {
    return { status: 'review', notOnFile: true, message: 'This email isn\'t registered with a point person for this group. Your changes were sent to the map team to review.' };
  }
  var why = queued.split(' · ')[0];
  return { status: 'review', message: 'Your changes were sent to the map team to check first: ' + (why.split(' — ')[1] || why) + '.' };
}

// ---------------------------------------------------------------- the map's Feedback button (Nov 23)

/**
 * A note from the Feedback button on the map: no sign-in, saved to the Feedback tab (status "new") like the feedback
 * form. `page` says where on the map it was sent from; `website` is a hidden field only bots fill in.
 */
function mapFeedback_(b) {
  var msg = String(b.message || '').trim().slice(0, 4000);
  if (String(b.website || '')) return { ok: true, message: feedbackThanks_() }; // a bot: say thanks, keep nothing
  if (!msg) return { ok: false, error: 'Please write a note first.' };
  var email = String(b.email || '').trim().slice(0, 200);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'That email address doesn\'t look right. You can also leave it blank.' };
  var cache = CacheService.getScriptCache();
  var key = 'FEEDBACK_' + Math.floor(Date.now() / 3600000);
  var n = Number(cache.get(key) || 0);
  if (n >= FEEDBACK_PER_HOUR) return { ok: false, error: 'We\'ve had a lot of notes in the last hour. Please try again a little later.' };
  cache.put(key, String(n + 1), 3600);
  var a = {};
  a[Q.fbType] = 'Feedback button on the map';
  a[Q.fbMessage] = msg;
  a[Q.fbArea] = String(b.page || '').slice(0, 200);
  if (email) a[Q.fbFollowUp] = 'Yes';
  saveFeedback_(a, email);
  chatAlert_(msg, email, String(b.page || '').slice(0, 200));
  return { ok: true, message: feedbackThanks_() };
}
function feedbackThanks_() { return 'Thank you! Your note went straight to the map team.'; }

/**
 * Nov 29: an email the moment someone sends a message through the map's chat bubble. Who gets it: script property
 * FEEDBACK_ALERT_EMAIL (comma-separated, the whole map team) if set, otherwise the account that deployed the script.
 * Dec 9: everyone gets the same email, and Reply-To is the sender plus the whole team, so a plain Reply answers them
 * and keeps the team on one thread, where everyone can see who has already replied. Never blocks the message being saved.
 * Dec 18: script property FEEDBACK_ALERT_INBOX (the team's shared inbox) gets the alert as To, with everyone in
 * FEEDBACK_ALERT_EMAIL on CC, and is in the Reply-To too. The alert holds only the sender's message and one line on who
 * sent it and from where, since a reply quotes it back to them; the team-only bits (the sheet link) go in a separate
 * short note to the team.
 */
function chatAlertTo_() {
  var one = String(PropertiesService.getScriptProperties().getProperty('FEEDBACK_ALERT_EMAIL') || '').trim();
  if (one) return one.split(/[,;\s]+/).filter(function (e) { return /@/.test(e); });
  try { var me = Session.getEffectiveUser().getEmail(); if (me) return [me]; } catch (e) { /* no access */ }
  return confirmAlertTo_();
}
/** The team's shared inbox (script property FEEDBACK_ALERT_INBOX), or '' when not set. */
function chatAlertInbox_() {
  var v = String(PropertiesService.getScriptProperties().getProperty('FEEDBACK_ALERT_INBOX') || '').trim();
  return /@/.test(v) ? v : '';
}
/** Pure: To and CC for an alert: the inbox as To with the team on CC, or (no inbox) the team as To. No repeats. */
function chatAlertAddressing_(inbox, team) {
  var all = chatReplyTo_(inbox, team).split(',').filter(function (e) { return e; });
  if (!inbox) return { to: all.join(','), cc: '', all: all };
  return { to: all[0], cc: all.slice(1).join(','), all: all };
}
/** Pure: the alert's subject and body. With an email, the body is only what a reply may quote back to the sender. */
function chatAlertText_(msg, email, page) {
  var first = msg.replace(/\s+/g, ' ').slice(0, 60);
  var subject = 'New chat message on the map: ' + first + (msg.length > 60 ? '…' : '');
  if (email) return { subject: subject, body: msg + '\n\n— ' + email + (page ? ' · ' + page : '') };
  return {
    subject: subject,
    body: msg + '\n\n— No email left, so there is no way to reply.' + (page ? '\nSent from: ' + page : '') +
      '\n\nIt is saved on the Feedback tab: ' + ss_().getUrl(),
  };
}
/** Pure: the short note to the team that goes with an alert they can reply to (never quoted to the sender). */
function chatTeamNoteText_(msg, email) {
  var first = msg.replace(/\s+/g, ' ').slice(0, 60);
  return {
    subject: 'Team note: chat message from ' + email + ' (' + first + (msg.length > 60 ? '…' : '') + ')',
    body: 'For the team only. To answer ' + email + ', hit Reply on the alert "New chat message on the map: ' + first +
      (msg.length > 60 ? '…' : '') + '". Check that thread first in case someone already replied.\n\n' +
      'It is saved on the Feedback tab: ' + ss_().getUrl(),
  };
}
/** The map team, as for chat alerts: the team inbox as To, everyone in FEEDBACK_ALERT_EMAIL on CC. */
function teamAddressing_() { return chatAlertAddressing_(chatAlertInbox_(), chatAlertTo_()); }
/**
 * Dec 19 (Nathan: "It should email the team account as well as individual accounts"): the moment a new group signs up
 * on the map, before it confirms its email, the team hears about it, since an unconfirmed sign-up never reaches Needs
 * Review. Team-only, so it may hold the form's words. Never blocks the sign-up.
 */
function newGroupTeamAlert_(email, a, known) {
  try {
    var t = teamAddressing_();
    if (!t.all.length || !mailBudgetOk_(t.all.length)) return;
    var name = String(a[Q.orgName] || '(no name given)').replace(/\s+/g, ' ').trim().slice(0, 80);
    var site = String(a[Q.website] || '').trim().slice(0, 200);
    sendMail_(t.to, 'New group sign-up on the map: ' + name + (known ? '' : ' (email not confirmed yet)'),
      name + ' just signed up on the map from ' + email + (site ? '\nWebsite: ' + site : '') + '\n\n' +
      (known ? 'That email is on file, so ' : 'They have a link to confirm their email. Once they open it, ') +
      'the group lands on the "Needs Review" tab: ' + ss_().getUrl() +
      (known ? '' : '\nIf they never confirm, nothing reaches Needs Review, so this email is the only record besides the Change Log.'),
      email + ',' + t.all.join(','), t.cc);
  } catch (e) { /* email quota or no mail access: the Change Log still has it */ }
}
/** Pure: Reply-To for an alert: the sender first (when they left an email), then every team address, no repeats. */
function chatReplyTo_(email, team) {
  var out = [];
  [email].concat(team || []).forEach(function (e) {
    e = String(e || '').trim();
    if (/@/.test(e) && out.map(function (x) { return x.toLowerCase(); }).indexOf(e.toLowerCase()) === -1) out.push(e);
  });
  return out.join(',');
}
function chatAlert_(msg, email, page) {
  try {
    var a = chatAlertAddressing_(chatAlertInbox_(), chatAlertTo_());
    if (!a.all.length || !mailBudgetOk_(a.all.length)) return;
    var t = chatAlertText_(msg, email, page);
    sendMail_(a.to, t.subject, t.body, chatReplyTo_(email, a.all), a.cc);
    if (!email || !mailBudgetOk_(a.all.length)) return;
    var n = chatTeamNoteText_(msg, email);
    sendMail_(a.to, n.subject, n.body, a.all.join(','), a.cc);
  } catch (e) { /* email quota or no mail access: the Feedback tab still has it */ }
}
