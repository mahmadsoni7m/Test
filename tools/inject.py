import os, re
d = os.path.join("app", "src", "main", "assets", "www")
files = sorted(f for f in os.listdir(os.path.join(d, "questions")) if f.endswith(".js"))
tags = "\n".join('<script src="questions/%s"></script>' % f for f in files)
p = os.path.join(d, "index.html")
t = open(p, encoding="utf-8").read()
t = re.sub(r"<!--Q-->.*?<!--/Q-->", lambda m: "<!--Q-->\n" + tags + "\n<!--/Q-->", t, flags=re.S)
open(p, "w", encoding="utf-8").write(t)
print("OK:", len(files), "files")
