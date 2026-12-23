# Builds the Loading mockup: the map's built index.html (real loading screen) without the map's code, plus the review panel.
import re,sys
built,mk,tail,out=sys.argv[1:]
s=open(built,encoding="utf-8").read()
s=re.sub(r'\s*<script type="module"[^>]*></script>','',s)
s=re.sub(r'\s*<link rel="(stylesheet|modulepreload)"[^>]*>','',s)
s=s.replace("<title>MA Climate Organization Map</title>","<title>Mockup: Loading (loading screen)</title>\n    <meta name=\"claude:search\" content=\"A design mockup of a climate map's loading screen, held open so it can be reviewed. Pick options in a review panel to restyle the button, the acknowledgement text and the tip, then copy or send the picks. Dark navy screen with a growing network animation and a progress bar.\">",1)
t=open(tail,encoding="utf-8").read().replace("/*MK*/",open(mk,encoding="utf-8").read(),1)
s=s.replace("</body>",t,1)
open(out,"w",encoding="utf-8").write(s)
