# The 3D offer database on /about

`offer-3d.min.js` draws the moving database in the offer card. It is built from `scene.js` and `stage.js` with three.js 0.170.0.

To change it, edit `scene.js`, then from an empty folder holding both source files:

    npm i three@0.170.0 esbuild
    npx esbuild scene.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=offer-3d.min.js

Raise the `?v=` number in `about/index.html` so phones fetch the new file.

The page's own drawing stays in place when 3D can't run, when the visitor asks for less motion, or when their phone saves data.

Method: MotionSites 3D Website Builder skill, starting from its Auvane reference. `stage.js` comes from that skill, © 2026 MotionSites, MIT License. three.js is © Three.js Authors, MIT License.
