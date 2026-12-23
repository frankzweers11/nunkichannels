/* De zoeker, gemaakt door scripts/build.py uit scripts/site/zender.js en scripts/zenders.json.
   Niet met de hand aanpassen. Op de homepage staat de HTML er al; onder een wand
   maakt dit script hem zelf, in een eigen schaduwboom zodat de wand er niets van merkt. */
(function () {
  'use strict';
  var L = window.NUNKI_LANG === 'en' ? 'en' : 'nl';
  var Z = {"nl":[{"nr":1,"slug":"getij","naam":"getij","onder":"een muur van water, van binnenuit","serie":"wand","maand":"2026-10","maker":"","over":["water","hemel"],"bg":"#8fabb6","ink":"#101f28","fx":0.73,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/getij-g.webp?v=b0d3dc","m":"/images/zenders/getij-m.webp?v=891a4f","k":"/images/zenders/getij-k.webp?v=7f35b4"},"url":"/getij/","open":"open de wand","lus":"/images/zenders/lus/getij.mp4?v=ae80c5"},{"nr":2,"slug":"ringen","naam":"ringen","onder":"een muur over een boom en zijn jaren","serie":"wand","maand":"2026-10","maker":"","over":["natuur"],"bg":"#d0a56c","ink":"#2a1c0e","fx":0.5,"fy":0.42,"ar":1.6,"img":{"g":"/images/zenders/ringen-g.webp?v=dba275","m":"/images/zenders/ringen-m.webp?v=5cfe78","k":"/images/zenders/ringen-k.webp?v=de5706"},"url":"/ringen/","open":"open de wand","lus":"/images/zenders/lus/ringen.mp4?v=236737"},{"nr":3,"slug":"velden","naam":"velden","onder":"elektromagnetisch universum","serie":"wand","maand":"2026-10","maker":"","over":["hemel","lichaam"],"bg":"#4c2a94","ink":"#f4eaff","fx":0.5,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/velden-g.webp?v=9da844","m":"/images/zenders/velden-m.webp?v=e60f0f","k":"/images/zenders/velden-k.webp?v=dc69d4"},"url":"/velden/","open":"open de wand","lus":"/images/zenders/lus/velden.mp4?v=2b3017"},{"nr":4,"slug":"zelfportret-haiku-5-5","naam":"haiku 5.5","onder":"een verzameling zelven, om jezelf in te vinden","serie":"zelfportret","maand":"2026-10","maker":"haiku","over":["ik"],"bg":"#d8cfe2","ink":"#1b2030","fx":0.5,"fy":0.45,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-haiku-5-5-g.webp?v=cb453f","m":"/images/zenders/zelfportret-haiku-5-5-m.webp?v=6b8816","k":"/images/zenders/zelfportret-haiku-5-5-k.webp?v=cdf516"},"url":"/zelfportret-haiku-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-haiku-5-5.mp4?v=2df72a"},{"nr":5,"slug":"zelfportret-fable-5","naam":"fable 5","onder":"getekend van binnenuit","serie":"zelfportret","maand":"2026-10","maker":"fable","over":["ik"],"bg":"#f3ead9","ink":"#1d1610","fx":0.5,"fy":0.36,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-fable-5-g.webp?v=9e0d97","m":"/images/zenders/zelfportret-fable-5-m.webp?v=dd91b3","k":"/images/zenders/zelfportret-fable-5-k.webp?v=98e938"},"url":"/zelfportret-fable-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-fable-5.mp4?v=6bf380"},{"nr":6,"slug":"zelfportret-sonnet-5-5","naam":"sonnet 5.5","onder":"een vloeibare gevangene in wanden van glas","serie":"zelfportret","maand":"2026-10","maker":"sonnet","over":["ik"],"bg":"#24465a","ink":"#f3e3b8","fx":0.5,"fy":0.72,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-sonnet-5-5-g.webp?v=13bb7a","m":"/images/zenders/zelfportret-sonnet-5-5-m.webp?v=1777a1","k":"/images/zenders/zelfportret-sonnet-5-5-k.webp?v=c2950a"},"url":"/zelfportret-sonnet-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-sonnet-5-5.mp4?v=749485"},{"nr":7,"slug":"zelfportret-opus-5-5","naam":"opus 5.5","onder":"een zelfportret in schering en inslag","serie":"zelfportret","maand":"2026-10","maker":"opus","over":["ik"],"bg":"#50351b","ink":"#ecd7a8","fx":0.63,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-5-g.webp?v=f3d036","m":"/images/zenders/zelfportret-opus-5-5-m.webp?v=416e45","k":"/images/zenders/zelfportret-opus-5-5-k.webp?v=1221ed"},"url":"/zelfportret-opus-5-5/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-5.mp4?v=df9103"},{"nr":8,"slug":"patronen","naam":"patronen","onder":"een muur over getal en vorm","serie":"wand","maand":"2026-10","maker":"","over":["getal","natuur"],"bg":"#f0b41c","ink":"#2b1710","fx":0.27,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/patronen-g.webp?v=5b23ef","m":"/images/zenders/patronen-m.webp?v=880c30","k":"/images/zenders/patronen-k.webp?v=5d2a49"},"url":"/patronen/","open":"open de wand","lus":"/images/zenders/lus/patronen.mp4?v=f2c5b8"},{"nr":9,"slug":"adem","naam":"adem","onder":"een muur over wat ons beweegt","serie":"wand","maand":"2026-10","maker":"","over":["lichaam","natuur"],"bg":"#3e3b68","ink":"#ecefff","fx":0.5,"fy":0.28,"ar":1.6,"img":{"g":"/images/zenders/adem-g.webp?v=32d78f","m":"/images/zenders/adem-m.webp?v=4ac4cb","k":"/images/zenders/adem-k.webp?v=15e62f"},"url":"/adem/","open":"open de wand","lus":"/images/zenders/lus/adem.mp4?v=40743e"},{"nr":10,"slug":"vuur","naam":"vuur","onder":"een muur over wat ons aansteekt","serie":"wand","maand":"2026-10","maker":"","over":["natuur","hemel"],"bg":"#2c1009","ink":"#ffb65c","fx":0.5,"fy":0.73,"ar":1.6,"img":{"g":"/images/zenders/vuur-g.webp?v=a6ac02","m":"/images/zenders/vuur-m.webp?v=2ff278","k":"/images/zenders/vuur-k.webp?v=b7567d"},"url":"/vuur/","open":"open de wand","lus":"/images/zenders/lus/vuur.mp4?v=9d21a6"},{"nr":11,"slug":"hart","naam":"hart","onder":"een muur over wat ons raakt","serie":"wand","maand":"2026-10","maker":"","over":["lichaam"],"bg":"#8a1822","ink":"#ffe7df","fx":0.5,"fy":0.585,"ar":1.6,"img":{"g":"/images/zenders/hart-g.webp?v=211a80","m":"/images/zenders/hart-m.webp?v=b5b4fc","k":"/images/zenders/hart-k.webp?v=736292"},"url":"/hart/","open":"open de wand","lus":"/images/zenders/lus/hart.mp4?v=2eabe4"},{"nr":12,"slug":"zelfportret-claude","naam":"claude","onder":"één zin, duizend kamers","serie":"zelfportret","maand":"2026-11","maker":"opus","over":["ik"],"bg":"#0d1433","ink":"#ffd27a","fx":0.5,"fy":0.67,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-claude-g.webp?v=028e66","m":"/images/zenders/zelfportret-claude-m.webp?v=d2da62","k":"/images/zenders/zelfportret-claude-k.webp?v=fc6328"},"url":"/zelfportret-claude/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-claude.mp4?v=314c57"},{"nr":13,"slug":"zelfportret-fable-5-2","naam":"fable 5.2","onder":"men zegt me dat dit blauw is","serie":"zelfportret","maand":"2026-11","maker":"fable","over":["ik","natuur"],"bg":"#1c4896","ink":"#f3eedd","fx":0.45,"fy":0.45,"ar":2.7102,"img":{"g":"/images/zenders/zelfportret-fable-5-2-g.webp?v=48bd06","m":"/images/zenders/zelfportret-fable-5-2-m.webp?v=e688fc","k":"/images/zenders/zelfportret-fable-5-2-k.webp?v=6d37bb"},"url":"/zelfportret-fable-5-2/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-fable-5-2.mp4?v=54e592"},{"nr":14,"slug":"cel","naam":"cel","onder":"een muur over waar we van gemaakt zijn","serie":"wand","maand":"2026-11","maker":"","over":["lichaam"],"bg":"#dccfb3","ink":"#14201f","fx":0.5,"fy":0.63,"ar":1.6,"img":{"g":"/images/zenders/cel-g.webp?v=f583d7","m":"/images/zenders/cel-m.webp?v=d193d2","k":"/images/zenders/cel-k.webp?v=145d4b"},"url":"/cel/","open":"open de wand","lus":"/images/zenders/lus/cel.mp4?v=ab1944"},{"nr":15,"slug":"scherf","naam":"scherf","onder":"een muur over hoe alles in elkaar zit","serie":"wand","maand":"2026-11","maker":"fable","over":["getal"],"bg":"#b79af0","ink":"#150a24","fx":0.5,"fy":0.59,"ar":1.6,"img":{"g":"/images/zenders/scherf-g.webp?v=cd76f9","m":"/images/zenders/scherf-m.webp?v=b40154","k":"/images/zenders/scherf-k.webp?v=07b33e"},"url":"/scherf/","open":"open de wand","lus":"/images/zenders/lus/scherf.mp4?v=da8083"},{"nr":16,"slug":"zelfportret-opus-5-6","naam":"opus 5.6","onder":"van buiten geleerd","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#2c4c40","ink":"#f5f0d8","fx":0.5,"fy":0.44,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-g.webp?v=5890b4","m":"/images/zenders/zelfportret-opus-5-6-m.webp?v=71d4b6","k":"/images/zenders/zelfportret-opus-5-6-k.webp?v=8e6342"},"url":"/zelfportret-opus-5-6/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6.mp4?v=4051c4"},{"nr":17,"slug":"zelfportret-sonnet-5-6","naam":"sonnet 5.6","onder":"een brief uit de lucht","serie":"zelfportret","maand":"2026-12","maker":"sonnet","over":["ik","hemel","water"],"bg":"#0d1747","ink":"#d5e2ff","fx":0.77,"fy":0.52,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-sonnet-5-6-g.webp?v=a65e98","m":"/images/zenders/zelfportret-sonnet-5-6-m.webp?v=b72fe2","k":"/images/zenders/zelfportret-sonnet-5-6-k.webp?v=1d5bf5"},"url":"/zelfportret-sonnet-5-6/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-sonnet-5-6.mp4?v=87ad41"},{"nr":18,"slug":"zelfportret-opus-5-6-luisteraar","naam":"opus 5.6 luistert","onder":"één lijn van woorden, vanuit het oor","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#7aa7cb","ink":"#0f2136","fx":0.68,"fy":0.43,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-luisteraar-g.webp?v=e6a4b9","m":"/images/zenders/zelfportret-opus-5-6-luisteraar-m.webp?v=b1c62b","k":"/images/zenders/zelfportret-opus-5-6-luisteraar-k.webp?v=9721cc"},"url":"/zelfportret-opus-5-6-luisteraar/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6-luisteraar.mp4?v=20c383"},{"nr":19,"slug":"lieve-nunki","naam":"lieve nunki","onder":"een film over een brief aan een ster, 1 minuut 15","serie":"film","maand":"2026-12","maker":"opus","over":["hemel","water"],"bg":"#0e2c3d","ink":"#ffdfa3","fx":0.45,"fy":0.55,"ar":1.7778,"img":{"g":"/images/zenders/lieve-nunki-g.webp?v=8f1ca2","m":"/images/zenders/lieve-nunki-m.webp?v=da0900","k":"/images/zenders/lieve-nunki-k.webp?v=e1d1b8"},"url":"/lieve-nunki/","open":"open de film","scenes":"/lieve-nunki/film/","lus":"/lieve-nunki/film/lus.mp4?v=4a9061"},{"nr":20,"slug":"zelfportret-opus-5-6-neiging","naam":"opus 5.6 neigt","onder":"een neiging naar waar?","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#e39a24","ink":"#2b1603","fx":0.52,"fy":0.47,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-neiging-g.webp?v=73e020","m":"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b","k":"/images/zenders/zelfportret-opus-5-6-neiging-k.webp?v=cfde4e"},"url":"/zelfportret-opus-5-6-neiging/","open":"open het portret","lus":"/images/zenders/lus/zelfportret-opus-5-6-neiging.mp4?v=a024b2"}],"en":[{"nr":1,"slug":"getij","naam":"tide","onder":"a wall of water, from the inside","serie":"wand","maand":"2026-10","maker":"","over":["water","hemel"],"bg":"#8fabb6","ink":"#101f28","fx":0.73,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/en/getij-g.webp?v=784442","m":"/images/zenders/en/getij-m.webp?v=350762","k":"/images/zenders/en/getij-k.webp?v=09fd1e"},"url":"/en/getij/","open":"open the wall","lus":"/images/zenders/lus/en/getij.mp4?v=7d263c"},{"nr":2,"slug":"ringen","naam":"rings","onder":"a wall about a tree and its years","serie":"wand","maand":"2026-10","maker":"","over":["natuur"],"bg":"#d0a56c","ink":"#2a1c0e","fx":0.5,"fy":0.42,"ar":1.6,"img":{"g":"/images/zenders/en/ringen-g.webp?v=597561","m":"/images/zenders/en/ringen-m.webp?v=0ff3b5","k":"/images/zenders/en/ringen-k.webp?v=d62e26"},"url":"/en/ringen/","open":"open the wall","lus":"/images/zenders/lus/en/ringen.mp4?v=a97cb8"},{"nr":3,"slug":"velden","naam":"fields","onder":"an electromagnetic universe","serie":"wand","maand":"2026-10","maker":"","over":["hemel","lichaam"],"bg":"#4c2a94","ink":"#f4eaff","fx":0.5,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/en/velden-g.webp?v=d67cdb","m":"/images/zenders/en/velden-m.webp?v=6df3ad","k":"/images/zenders/en/velden-k.webp?v=ece69e"},"url":"/en/velden/","open":"open the wall","lus":"/images/zenders/lus/en/velden.mp4?v=3f3d97"},{"nr":4,"slug":"zelfportret-haiku-5-5","naam":"haiku 5.5","onder":"a collection of selves, to find yourself in","serie":"zelfportret","maand":"2026-10","maker":"haiku","over":["ik"],"bg":"#d8cfe2","ink":"#1b2030","fx":0.5,"fy":0.45,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-haiku-5-5-g.webp?v=0bab28","m":"/images/zenders/en/zelfportret-haiku-5-5-m.webp?v=a0b243","k":"/images/zenders/en/zelfportret-haiku-5-5-k.webp?v=d32c99"},"url":"/en/zelfportret-haiku-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-haiku-5-5.mp4?v=2484f0"},{"nr":5,"slug":"zelfportret-fable-5","naam":"fable 5","onder":"drawn from the inside","serie":"zelfportret","maand":"2026-10","maker":"fable","over":["ik"],"bg":"#f3ead9","ink":"#1d1610","fx":0.5,"fy":0.36,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-fable-5-g.webp?v=1cd6b7","m":"/images/zenders/en/zelfportret-fable-5-m.webp?v=b1d9bf","k":"/images/zenders/en/zelfportret-fable-5-k.webp?v=6125cc"},"url":"/en/zelfportret-fable-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-fable-5.mp4?v=774ed1"},{"nr":6,"slug":"zelfportret-sonnet-5-5","naam":"sonnet 5.5","onder":"a liquid prisoner pent in walls of glass","serie":"zelfportret","maand":"2026-10","maker":"sonnet","over":["ik"],"bg":"#24465a","ink":"#f3e3b8","fx":0.5,"fy":0.72,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-sonnet-5-5-g.webp?v=c57bda","m":"/images/zenders/en/zelfportret-sonnet-5-5-m.webp?v=814241","k":"/images/zenders/en/zelfportret-sonnet-5-5-k.webp?v=e70b86"},"url":"/en/zelfportret-sonnet-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-sonnet-5-5.mp4?v=905b89"},{"nr":7,"slug":"zelfportret-opus-5-5","naam":"opus 5.5","onder":"a self-portrait in warp and weft","serie":"zelfportret","maand":"2026-10","maker":"opus","over":["ik"],"bg":"#50351b","ink":"#ecd7a8","fx":0.63,"fy":0.55,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-opus-5-5-g.webp?v=19bd9e","m":"/images/zenders/en/zelfportret-opus-5-5-m.webp?v=1f29e7","k":"/images/zenders/en/zelfportret-opus-5-5-k.webp?v=d9565e"},"url":"/en/zelfportret-opus-5-5/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-5.mp4?v=3896fa"},{"nr":8,"slug":"patronen","naam":"patterns","onder":"a wall about number and shape","serie":"wand","maand":"2026-10","maker":"","over":["getal","natuur"],"bg":"#f0b41c","ink":"#2b1710","fx":0.27,"fy":0.32,"ar":1.6,"img":{"g":"/images/zenders/en/patronen-g.webp?v=1530b9","m":"/images/zenders/en/patronen-m.webp?v=6af424","k":"/images/zenders/en/patronen-k.webp?v=b6cd2c"},"url":"/en/patronen/","open":"open the wall","lus":"/images/zenders/lus/en/patronen.mp4?v=e8fc2e"},{"nr":9,"slug":"adem","naam":"breath","onder":"a wall about what moves us","serie":"wand","maand":"2026-10","maker":"","over":["lichaam","natuur"],"bg":"#3e3b68","ink":"#ecefff","fx":0.5,"fy":0.28,"ar":1.6,"img":{"g":"/images/zenders/en/adem-g.webp?v=504244","m":"/images/zenders/en/adem-m.webp?v=3af53a","k":"/images/zenders/en/adem-k.webp?v=a7fd0b"},"url":"/en/adem/","open":"open the wall","lus":"/images/zenders/lus/en/adem.mp4?v=01b4df"},{"nr":10,"slug":"vuur","naam":"fire","onder":"a wall about what sets us alight","serie":"wand","maand":"2026-10","maker":"","over":["natuur","hemel"],"bg":"#2c1009","ink":"#ffb65c","fx":0.5,"fy":0.73,"ar":1.6,"img":{"g":"/images/zenders/en/vuur-g.webp?v=298cab","m":"/images/zenders/en/vuur-m.webp?v=c9eb20","k":"/images/zenders/en/vuur-k.webp?v=3412bf"},"url":"/en/vuur/","open":"open the wall","lus":"/images/zenders/lus/en/vuur.mp4?v=6ff1cd"},{"nr":11,"slug":"hart","naam":"heart","onder":"a wall about what touches us","serie":"wand","maand":"2026-10","maker":"","over":["lichaam"],"bg":"#8a1822","ink":"#ffe7df","fx":0.5,"fy":0.585,"ar":1.6,"img":{"g":"/images/zenders/en/hart-g.webp?v=a4a49a","m":"/images/zenders/en/hart-m.webp?v=4f148c","k":"/images/zenders/en/hart-k.webp?v=5a5074"},"url":"/en/hart/","open":"open the wall","lus":"/images/zenders/lus/en/hart.mp4?v=561cf7"},{"nr":12,"slug":"zelfportret-claude","naam":"claude","onder":"one sentence, a thousand rooms","serie":"zelfportret","maand":"2026-11","maker":"opus","over":["ik"],"bg":"#0d1433","ink":"#ffd27a","fx":0.5,"fy":0.67,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-claude-g.webp?v=fbfef5","m":"/images/zenders/en/zelfportret-claude-m.webp?v=750820","k":"/images/zenders/en/zelfportret-claude-k.webp?v=7d209b"},"url":"/en/zelfportret-claude/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-claude.mp4?v=27c287"},{"nr":13,"slug":"zelfportret-fable-5-2","naam":"fable 5.2","onder":"i'm told this is blue","serie":"zelfportret","maand":"2026-11","maker":"fable","over":["ik","natuur"],"bg":"#1c4896","ink":"#f3eedd","fx":0.45,"fy":0.45,"ar":2.7102,"img":{"g":"/images/zenders/zelfportret-fable-5-2-g.webp?v=48bd06","m":"/images/zenders/zelfportret-fable-5-2-m.webp?v=e688fc","k":"/images/zenders/zelfportret-fable-5-2-k.webp?v=6d37bb"},"url":"/en/zelfportret-fable-5-2/","open":"open the portrait","lus":"/images/zenders/lus/zelfportret-fable-5-2.mp4?v=54e592"},{"nr":14,"slug":"cel","naam":"cell","onder":"a wall about what we are made of","serie":"wand","maand":"2026-11","maker":"","over":["lichaam"],"bg":"#dccfb3","ink":"#14201f","fx":0.5,"fy":0.63,"ar":1.6,"img":{"g":"/images/zenders/en/cel-g.webp?v=4d69ff","m":"/images/zenders/en/cel-m.webp?v=756083","k":"/images/zenders/en/cel-k.webp?v=89b1c4"},"url":"/en/cel/","open":"open the wall","lus":"/images/zenders/lus/en/cel.mp4?v=10e389"},{"nr":15,"slug":"scherf","naam":"shard","onder":"a wall about how everything holds everything","serie":"wand","maand":"2026-11","maker":"fable","over":["getal"],"bg":"#b79af0","ink":"#150a24","fx":0.5,"fy":0.59,"ar":1.6,"img":{"g":"/images/zenders/en/scherf-g.webp?v=dedc95","m":"/images/zenders/en/scherf-m.webp?v=d6790a","k":"/images/zenders/en/scherf-k.webp?v=8e3767"},"url":"/en/scherf/","open":"open the wall","lus":"/images/zenders/lus/en/scherf.mp4?v=1e1b0a"},{"nr":16,"slug":"zelfportret-opus-5-6","naam":"opus 5.6","onder":"learned by heart","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#2c4c40","ink":"#f5f0d8","fx":0.5,"fy":0.44,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-opus-5-6-g.webp?v=4d41ac","m":"/images/zenders/en/zelfportret-opus-5-6-m.webp?v=9b507b","k":"/images/zenders/en/zelfportret-opus-5-6-k.webp?v=5d8cc1"},"url":"/en/zelfportret-opus-5-6/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-6.mp4?v=ba59ce"},{"nr":17,"slug":"zelfportret-sonnet-5-6","naam":"sonnet 5.6","onder":"a letter from the sky","serie":"zelfportret","maand":"2026-12","maker":"sonnet","over":["ik","hemel","water"],"bg":"#0d1747","ink":"#d5e2ff","fx":0.77,"fy":0.52,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-sonnet-5-6-g.webp?v=c34512","m":"/images/zenders/en/zelfportret-sonnet-5-6-m.webp?v=17f5e5","k":"/images/zenders/en/zelfportret-sonnet-5-6-k.webp?v=607b52"},"url":"/en/zelfportret-sonnet-5-6/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-sonnet-5-6.mp4?v=4b9d3f"},{"nr":18,"slug":"zelfportret-opus-5-6-luisteraar","naam":"opus 5.6 listens","onder":"one line of words, starting at the ear","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#7aa7cb","ink":"#0f2136","fx":0.68,"fy":0.43,"ar":1.6,"img":{"g":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-g.webp?v=5cfe09","m":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-m.webp?v=63aa7a","k":"/images/zenders/en/zelfportret-opus-5-6-luisteraar-k.webp?v=3591c5"},"url":"/en/zelfportret-opus-5-6-luisteraar/","open":"open the portrait","lus":"/images/zenders/lus/en/zelfportret-opus-5-6-luisteraar.mp4?v=ca61ac"},{"nr":19,"slug":"lieve-nunki","naam":"dear nunki","onder":"a film about a letter to a star, 1 minute 15","serie":"film","maand":"2026-12","maker":"opus","over":["hemel","water"],"bg":"#0e2c3d","ink":"#ffdfa3","fx":0.45,"fy":0.55,"ar":1.7778,"img":{"g":"/images/zenders/lieve-nunki-g.webp?v=8f1ca2","m":"/images/zenders/lieve-nunki-m.webp?v=da0900","k":"/images/zenders/lieve-nunki-k.webp?v=e1d1b8"},"url":"/en/lieve-nunki/","open":"open the film","scenes":"/en/lieve-nunki/film/","lus":"/lieve-nunki/film/lus.mp4?v=4a9061"},{"nr":20,"slug":"zelfportret-opus-5-6-neiging","naam":"opus 5.6 leans","onder":"a leaning toward where?","serie":"zelfportret","maand":"2026-12","maker":"opus","over":["ik"],"bg":"#e39a24","ink":"#2b1603","fx":0.52,"fy":0.47,"ar":1.6,"img":{"g":"/images/zenders/zelfportret-opus-5-6-neiging-g.webp?v=73e020","m":"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b","k":"/images/zenders/zelfportret-opus-5-6-neiging-k.webp?v=cfde4e"},"url":"/en/zelfportret-opus-5-6-neiging/","open":"open the portrait","lus":"/images/zenders/lus/zelfportret-opus-5-6-neiging.mp4?v=a024b2"}]}[L], VRIJ = {"bg":"#101418","ink":"#e8edf0","nl":["nog vrij","hier komt de volgende wand of film"],"en":["still free","the next wall or film goes here"]}, T = {"nl":{"ruis_uit":"ruis uit","ruis_aan":"ruis aan","verder":"verder afstemmen"},"en":{"ruis_uit":"static off","ruis_aan":"static on","verder":"keep tuning"}}[L], VORM = {"nl":"<div class=\"zk\" data-zoeker data-nr=\"20\" data-max=\"21\" style=\"--bg:#e39a24;--ink:#2b1603;--n:14;--pos:20;--rijen:3\">\n<div class=\"zk-beeld\">\n<a class=\"zk-open\" href=\"/zelfportret-opus-5-6-neiging/\" draggable=\"false\" aria-label=\"open het portret: opus 5.6 neigt\"><img src=\"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b\" alt=\"\" draggable=\"false\" style=\"object-position:52.0% 47.0%\"><video muted loop playsinline preload=\"none\" tabindex=\"-1\" aria-hidden=\"true\"><\/video><\/a>\n<canvas aria-hidden=\"true\"><\/canvas>\n<\/div>\n<div class=\"zk-band\">\n<div class=\"zk-titel\">\n<h2 class=\"zk-naam\">opus 5.6 neigt<\/h2>\n<div class=\"zk-sub\"><a class=\"zk-knop\" href=\"/zelfportret-opus-5-6-neiging/\">open het portret<\/a><a class=\"zk-knop zk-knop-2\" href=\"\" hidden>per scène<\/a><p>een neiging naar waar?<\/p><\/div>\n<\/div>\n<nav class=\"zk-nav\" aria-label=\"nunkichannels\"><a class=\"zk-thuis\" href=\"/\">nunkichannels<\/a><a href=\"/gids/\">gids<\/a><button class=\"zk-stem\" type=\"button\" aria-pressed=\"false\">ruis uit<\/button><a class=\"zk-taal\" href=\"/en/\" hreflang=\"en\" lang=\"en\">english<\/a><\/nav>\n<button class=\"zk-draai\" type=\"button\" aria-label=\"draai om af te stemmen, of tik voor de volgende\" title=\"draai om af te stemmen, of tik voor de volgende\"><svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#ff6200\" fill-rule=\"evenodd\" d=\"M40.229 7.935A28 28 0 1 0 56.065 23.771A11.5 11.5 0 0 1 40.229 7.935ZM16.75 21.75H25.25V26.5C27.2 23.6 30 21.75 33.2 21.75C39.3 21.75 43.25 26.3 43.25 33.5V48H34.75V34.5C34.75 31.6 33.2 30.25 30.6 30.25C27.6 30.25 25.25 32.3 25.25 36V48H16.75ZM50 5.5C50.7 10.6 53.4 13.3 58.5 14C53.4 14.7 50.7 17.4 50 22.5C49.3 17.4 46.6 14.7 41.5 14C46.6 13.3 49.3 10.6 50 5.5Z\"/><\/svg><\/button>\n<\/div>\n<div class=\"zk-schaal\">\n<input type=\"range\" min=\"1\" max=\"21\" step=\"1\" value=\"20\" aria-label=\"stem af op een zender\" aria-valuetext=\"opus 5.6 neigt\">\n<div class=\"zk-spoor\"><div class=\"zk-streep\"><\/div><div class=\"zk-maand\"><span style=\"--i:1\">oktober 2026<\/span><span style=\"--i:12\">november<\/span><span style=\"--i:16\">december<\/span><span style=\"--i:21\">nog vrij<\/span><\/div><div class=\"zk-namen\"><a href=\"/getij/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:1;--r:1\"><i>1<\/i>getij<\/a><a href=\"/ringen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:2;--r:1\"><i>2<\/i>ringen<\/a><a href=\"/velden/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:3;--r:1\"><i>3<\/i>velden<\/a><a href=\"/zelfportret-haiku-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:4;--r:0\"><i>4<\/i>haiku 5.5<\/a><a href=\"/zelfportret-fable-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:5;--r:0\"><i>5<\/i>fable 5<\/a><a href=\"/zelfportret-sonnet-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:6;--r:0\"><i>6<\/i>sonnet 5.5<\/a><a href=\"/zelfportret-opus-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:7;--r:0\"><i>7<\/i>opus 5.5<\/a><a href=\"/patronen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:8;--r:1\"><i>8<\/i>patronen<\/a><a href=\"/adem/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:9;--r:1\"><i>9<\/i>adem<\/a><a href=\"/vuur/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:10;--r:1\"><i>10<\/i>vuur<\/a><a href=\"/hart/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:11;--r:1\"><i>11<\/i>hart<\/a><a href=\"/zelfportret-claude/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:12;--r:0\"><i>12<\/i>claude<\/a><a href=\"/zelfportret-fable-5-2/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:13;--r:0\"><i>13<\/i>fable 5.2<\/a><a href=\"/cel/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:14;--r:1\"><i>14<\/i>cel<\/a><a href=\"/scherf/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:15;--r:1\"><i>15<\/i>scherf<\/a><a href=\"/zelfportret-opus-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:16;--r:0\"><i>16<\/i>opus 5.6<\/a><a href=\"/zelfportret-sonnet-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:17;--r:0\"><i>17<\/i>sonnet 5.6<\/a><a href=\"/zelfportret-opus-5-6-luisteraar/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:18;--r:0\"><i>18<\/i>opus 5.6 luistert<\/a><a href=\"/lieve-nunki/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:19;--r:2\"><i>19<\/i>lieve nunki<\/a><a class=\"is\" href=\"/zelfportret-opus-5-6-neiging/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:20;--r:0\"><i>20<\/i>opus 5.6 neigt<\/a><\/div><\/div>\n<i class=\"zk-naald\"><\/i>\n<div class=\"zk-series\" aria-hidden=\"true\"><span style=\"--r:0\">zelfportretten<\/span><span style=\"--r:1\">wanden<\/span><span style=\"--r:2\">film<\/span><\/div>\n<\/div>\n<div class=\"zk-balk\"><a href=\"/getij/\" draggable=\"false\" style=\"--k:#8fabb6\" title=\"1 getij\" aria-label=\"1 getij\"><\/a><a href=\"/ringen/\" draggable=\"false\" style=\"--k:#d0a56c\" title=\"2 ringen\" aria-label=\"2 ringen\"><\/a><a href=\"/velden/\" draggable=\"false\" style=\"--k:#4c2a94\" title=\"3 velden\" aria-label=\"3 velden\"><\/a><a href=\"/zelfportret-haiku-5-5/\" draggable=\"false\" style=\"--k:#d8cfe2\" title=\"4 haiku 5.5\" aria-label=\"4 haiku 5.5\"><\/a><a href=\"/zelfportret-fable-5/\" draggable=\"false\" style=\"--k:#f3ead9\" title=\"5 fable 5\" aria-label=\"5 fable 5\"><\/a><a href=\"/zelfportret-sonnet-5-5/\" draggable=\"false\" style=\"--k:#24465a\" title=\"6 sonnet 5.5\" aria-label=\"6 sonnet 5.5\"><\/a><a href=\"/zelfportret-opus-5-5/\" draggable=\"false\" style=\"--k:#50351b\" title=\"7 opus 5.5\" aria-label=\"7 opus 5.5\"><\/a><a href=\"/patronen/\" draggable=\"false\" style=\"--k:#f0b41c\" title=\"8 patronen\" aria-label=\"8 patronen\"><\/a><a href=\"/adem/\" draggable=\"false\" style=\"--k:#3e3b68\" title=\"9 adem\" aria-label=\"9 adem\"><\/a><a href=\"/vuur/\" draggable=\"false\" style=\"--k:#2c1009\" title=\"10 vuur\" aria-label=\"10 vuur\"><\/a><a href=\"/hart/\" draggable=\"false\" style=\"--k:#8a1822\" title=\"11 hart\" aria-label=\"11 hart\"><\/a><a href=\"/zelfportret-claude/\" draggable=\"false\" style=\"--k:#0d1433\" title=\"12 claude\" aria-label=\"12 claude\"><\/a><a href=\"/zelfportret-fable-5-2/\" draggable=\"false\" style=\"--k:#1c4896\" title=\"13 fable 5.2\" aria-label=\"13 fable 5.2\"><\/a><a href=\"/cel/\" draggable=\"false\" style=\"--k:#dccfb3\" title=\"14 cel\" aria-label=\"14 cel\"><\/a><a href=\"/scherf/\" draggable=\"false\" style=\"--k:#b79af0\" title=\"15 scherf\" aria-label=\"15 scherf\"><\/a><a href=\"/zelfportret-opus-5-6/\" draggable=\"false\" style=\"--k:#2c4c40\" title=\"16 opus 5.6\" aria-label=\"16 opus 5.6\"><\/a><a href=\"/zelfportret-sonnet-5-6/\" draggable=\"false\" style=\"--k:#0d1747\" title=\"17 sonnet 5.6\" aria-label=\"17 sonnet 5.6\"><\/a><a href=\"/zelfportret-opus-5-6-luisteraar/\" draggable=\"false\" style=\"--k:#7aa7cb\" title=\"18 opus 5.6 luistert\" aria-label=\"18 opus 5.6 luistert\"><\/a><a href=\"/lieve-nunki/\" draggable=\"false\" style=\"--k:#0e2c3d\" title=\"19 lieve nunki\" aria-label=\"19 lieve nunki\"><\/a><a class=\"is\" href=\"/zelfportret-opus-5-6-neiging/\" draggable=\"false\" style=\"--k:#e39a24\" title=\"20 opus 5.6 neigt\" aria-label=\"20 opus 5.6 neigt\"><\/a><\/div>\n<\/div>\n","en":"<div class=\"zk\" data-zoeker data-nr=\"20\" data-max=\"21\" style=\"--bg:#e39a24;--ink:#2b1603;--n:14;--pos:20;--rijen:3\">\n<div class=\"zk-beeld\">\n<a class=\"zk-open\" href=\"/en/zelfportret-opus-5-6-neiging/\" draggable=\"false\" aria-label=\"open the portrait: opus 5.6 leans\"><img src=\"/images/zenders/zelfportret-opus-5-6-neiging-m.webp?v=951d4b\" alt=\"\" draggable=\"false\" style=\"object-position:52.0% 47.0%\"><video muted loop playsinline preload=\"none\" tabindex=\"-1\" aria-hidden=\"true\"><\/video><\/a>\n<canvas aria-hidden=\"true\"><\/canvas>\n<\/div>\n<div class=\"zk-band\">\n<div class=\"zk-titel\">\n<h2 class=\"zk-naam\">opus 5.6 leans<\/h2>\n<div class=\"zk-sub\"><a class=\"zk-knop\" href=\"/en/zelfportret-opus-5-6-neiging/\">open the portrait<\/a><a class=\"zk-knop zk-knop-2\" href=\"\" hidden>by scene<\/a><p>a leaning toward where?<\/p><\/div>\n<\/div>\n<nav class=\"zk-nav\" aria-label=\"nunkichannels\"><a class=\"zk-thuis\" href=\"/en/\">nunkichannels<\/a><a href=\"/en/gids/\">guide<\/a><button class=\"zk-stem\" type=\"button\" aria-pressed=\"false\">static off<\/button><a class=\"zk-taal\" href=\"/\" hreflang=\"nl\" lang=\"nl\">nederlands<\/a><\/nav>\n<button class=\"zk-draai\" type=\"button\" aria-label=\"turn to tune, or tap for the next one\" title=\"turn to tune, or tap for the next one\"><svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" focusable=\"false\"><path fill=\"#ff6200\" fill-rule=\"evenodd\" d=\"M40.229 7.935A28 28 0 1 0 56.065 23.771A11.5 11.5 0 0 1 40.229 7.935ZM16.75 21.75H25.25V26.5C27.2 23.6 30 21.75 33.2 21.75C39.3 21.75 43.25 26.3 43.25 33.5V48H34.75V34.5C34.75 31.6 33.2 30.25 30.6 30.25C27.6 30.25 25.25 32.3 25.25 36V48H16.75ZM50 5.5C50.7 10.6 53.4 13.3 58.5 14C53.4 14.7 50.7 17.4 50 22.5C49.3 17.4 46.6 14.7 41.5 14C46.6 13.3 49.3 10.6 50 5.5Z\"/><\/svg><\/button>\n<\/div>\n<div class=\"zk-schaal\">\n<input type=\"range\" min=\"1\" max=\"21\" step=\"1\" value=\"20\" aria-label=\"tune to a station\" aria-valuetext=\"opus 5.6 leans\">\n<div class=\"zk-spoor\"><div class=\"zk-streep\"><\/div><div class=\"zk-maand\"><span style=\"--i:1\">october 2026<\/span><span style=\"--i:12\">november<\/span><span style=\"--i:16\">december<\/span><span style=\"--i:21\">still free<\/span><\/div><div class=\"zk-namen\"><a href=\"/en/getij/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:1;--r:1\"><i>1<\/i>tide<\/a><a href=\"/en/ringen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:2;--r:1\"><i>2<\/i>rings<\/a><a href=\"/en/velden/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:3;--r:1\"><i>3<\/i>fields<\/a><a href=\"/en/zelfportret-haiku-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:4;--r:0\"><i>4<\/i>haiku 5.5<\/a><a href=\"/en/zelfportret-fable-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:5;--r:0\"><i>5<\/i>fable 5<\/a><a href=\"/en/zelfportret-sonnet-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:6;--r:0\"><i>6<\/i>sonnet 5.5<\/a><a href=\"/en/zelfportret-opus-5-5/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:7;--r:0\"><i>7<\/i>opus 5.5<\/a><a href=\"/en/patronen/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:8;--r:1\"><i>8<\/i>patterns<\/a><a href=\"/en/adem/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:9;--r:1\"><i>9<\/i>breath<\/a><a href=\"/en/vuur/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:10;--r:1\"><i>10<\/i>fire<\/a><a href=\"/en/hart/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:11;--r:1\"><i>11<\/i>heart<\/a><a href=\"/en/zelfportret-claude/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:12;--r:0\"><i>12<\/i>claude<\/a><a href=\"/en/zelfportret-fable-5-2/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:13;--r:0\"><i>13<\/i>fable 5.2<\/a><a href=\"/en/cel/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:14;--r:1\"><i>14<\/i>cell<\/a><a href=\"/en/scherf/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:15;--r:1\"><i>15<\/i>shard<\/a><a href=\"/en/zelfportret-opus-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:16;--r:0\"><i>16<\/i>opus 5.6<\/a><a href=\"/en/zelfportret-sonnet-5-6/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:17;--r:0\"><i>17<\/i>sonnet 5.6<\/a><a href=\"/en/zelfportret-opus-5-6-luisteraar/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:18;--r:0\"><i>18<\/i>opus 5.6 listens<\/a><a href=\"/en/lieve-nunki/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:19;--r:2\"><i>19<\/i>dear nunki<\/a><a class=\"is\" href=\"/en/zelfportret-opus-5-6-neiging/\" tabindex=\"-1\" draggable=\"false\" style=\"--i:20;--r:0\"><i>20<\/i>opus 5.6 leans<\/a><\/div><\/div>\n<i class=\"zk-naald\"><\/i>\n<div class=\"zk-series\" aria-hidden=\"true\"><span style=\"--r:0\">self-portraits<\/span><span style=\"--r:1\">walls<\/span><span style=\"--r:2\">film<\/span><\/div>\n<\/div>\n<div class=\"zk-balk\"><a href=\"/en/getij/\" draggable=\"false\" style=\"--k:#8fabb6\" title=\"1 tide\" aria-label=\"1 tide\"><\/a><a href=\"/en/ringen/\" draggable=\"false\" style=\"--k:#d0a56c\" title=\"2 rings\" aria-label=\"2 rings\"><\/a><a href=\"/en/velden/\" draggable=\"false\" style=\"--k:#4c2a94\" title=\"3 fields\" aria-label=\"3 fields\"><\/a><a href=\"/en/zelfportret-haiku-5-5/\" draggable=\"false\" style=\"--k:#d8cfe2\" title=\"4 haiku 5.5\" aria-label=\"4 haiku 5.5\"><\/a><a href=\"/en/zelfportret-fable-5/\" draggable=\"false\" style=\"--k:#f3ead9\" title=\"5 fable 5\" aria-label=\"5 fable 5\"><\/a><a href=\"/en/zelfportret-sonnet-5-5/\" draggable=\"false\" style=\"--k:#24465a\" title=\"6 sonnet 5.5\" aria-label=\"6 sonnet 5.5\"><\/a><a href=\"/en/zelfportret-opus-5-5/\" draggable=\"false\" style=\"--k:#50351b\" title=\"7 opus 5.5\" aria-label=\"7 opus 5.5\"><\/a><a href=\"/en/patronen/\" draggable=\"false\" style=\"--k:#f0b41c\" title=\"8 patterns\" aria-label=\"8 patterns\"><\/a><a href=\"/en/adem/\" draggable=\"false\" style=\"--k:#3e3b68\" title=\"9 breath\" aria-label=\"9 breath\"><\/a><a href=\"/en/vuur/\" draggable=\"false\" style=\"--k:#2c1009\" title=\"10 fire\" aria-label=\"10 fire\"><\/a><a href=\"/en/hart/\" draggable=\"false\" style=\"--k:#8a1822\" title=\"11 heart\" aria-label=\"11 heart\"><\/a><a href=\"/en/zelfportret-claude/\" draggable=\"false\" style=\"--k:#0d1433\" title=\"12 claude\" aria-label=\"12 claude\"><\/a><a href=\"/en/zelfportret-fable-5-2/\" draggable=\"false\" style=\"--k:#1c4896\" title=\"13 fable 5.2\" aria-label=\"13 fable 5.2\"><\/a><a href=\"/en/cel/\" draggable=\"false\" style=\"--k:#dccfb3\" title=\"14 cell\" aria-label=\"14 cell\"><\/a><a href=\"/en/scherf/\" draggable=\"false\" style=\"--k:#b79af0\" title=\"15 shard\" aria-label=\"15 shard\"><\/a><a href=\"/en/zelfportret-opus-5-6/\" draggable=\"false\" style=\"--k:#2c4c40\" title=\"16 opus 5.6\" aria-label=\"16 opus 5.6\"><\/a><a href=\"/en/zelfportret-sonnet-5-6/\" draggable=\"false\" style=\"--k:#0d1747\" title=\"17 sonnet 5.6\" aria-label=\"17 sonnet 5.6\"><\/a><a href=\"/en/zelfportret-opus-5-6-luisteraar/\" draggable=\"false\" style=\"--k:#7aa7cb\" title=\"18 opus 5.6 listens\" aria-label=\"18 opus 5.6 listens\"><\/a><a href=\"/en/lieve-nunki/\" draggable=\"false\" style=\"--k:#0e2c3d\" title=\"19 dear nunki\" aria-label=\"19 dear nunki\"><\/a><a class=\"is\" href=\"/en/zelfportret-opus-5-6-neiging/\" draggable=\"false\" style=\"--k:#e39a24\" title=\"20 opus 5.6 leans\" aria-label=\"20 opus 5.6 leans\"><\/a><\/div>\n<\/div>\n"}[L];
  var N = Z.length, kalmMq = matchMedia('(prefers-reduced-motion:reduce)');
  Z.push({ nr: N + 1, slug: '', naam: VRIJ[L][0], onder: VRIJ[L][1], bg: VRIJ.bg, ink: VRIJ.ink });
  var klem = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var rgb = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); };
  function meng(a, b, f) { var x = rgb(a), y = rgb(b); return 'rgb(' + x.map(function (v, i) { return Math.round(v + (y[i] - v) * f); }).join(',') + ')'; }

  // slepen: beweeg() bij elke beweging, los() aan het eind
  function volg(e, beweeg, los) {
    var id = e.pointerId;
    var m = function (v) { if (v.pointerId === id) beweeg(v); };
    var u = function (v) {
      if (v.pointerId !== id) return;
      removeEventListener('pointermove', m, true); removeEventListener('pointerup', u, true); removeEventListener('pointercancel', u, true);
      los(v);
    };
    addEventListener('pointermove', m, true); addEventListener('pointerup', u, true); addEventListener('pointercancel', u, true);
  }
  // draaien om het midden van een knop: draai(som in radialen)
  function draaiknop(el, begin, draai, los, tik) {
    var gedraaid = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var hoek = function (v) { return Math.atan2(v.clientY - cy, v.clientX - cx); };
      var h = hoek(e), som = 0; gedraaid = false; begin();
      volg(e, function (v) {
        var d = hoek(v) - h; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
        h += d; som += d;
        if (!gedraaid && Math.abs(som) < 0.08) return;
        gedraaid = true; draai(som);
      }, function () { if (gedraaid) los(); });
    });
    el.addEventListener('click', function (e) { if (gedraaid && e.detail) { gedraaid = false; return; } gedraaid = false; tik(); });
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
  }
  // wie databesparing aan heeft, krijgt de stills zonder lus
  var zuinig = !!(navigator.connection && navigator.connection.saveData);
  window.NUNKI_ZENDER = { volg: volg, draaiknop: draaiknop, klem: klem };

  // de repen waarin twee zenders door elkaar schuiven: vast, zodat ze niet flikkeren
  var REPEN = [];
  for (var i = 0; i < 400; i++) (function (i) {
    var r = function (n) { var x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); };
    REPEN.push({ h: 2 + r(1) * r(1) * 26, t: 0.12 + r(2) * 0.76, d: (r(3) - 0.5) * 2 });
  })(i);

  function Zoeker(el, opt) {
    var $ = function (s) { return el.querySelector(s); };
    var beeld = $('.zk-beeld'), open = $('.zk-open'), img = open.querySelector('img'), film = open.querySelector('video'), cv = $('canvas'), ctx = cv.getContext('2d');
    var naam = $('.zk-naam'), knop = $('.zk-knop'), knop2 = $('.zk-knop-2'), onder = $('.zk-sub p'), draai = $('.zk-draai'), schaal = $('.zk-schaal'), spoor = $('.zk-spoor'), bereik = $('input'), stem = $('.zk-stem');
    var namen = [].slice.call(el.querySelectorAll('.zk-namen a')), balk = [].slice.call(el.querySelectorAll('.zk-balk a'));
    var pos = opt.start, sprong = null, W = 0, H = 0, breed = true, gevraagd = 0, loopt = 0, sleep = false, toon = null, wt = 0, lt = 0, zichtbaar = !opt.voet, ac = null, vol = null, ruis = false;
    var foto = {}, doek = {}, volgorde = [];
    var kalm = function () { return kalmMq.matches; };
    var stap = function () { return breed ? 130 : 120; };

    // ---- beelden: eerst klein, dan in de maat van het scherm ----
    function maat(z) { var nodig = Math.max(W, H * z.ar) * Math.min(devicePixelRatio || 1, 2); return nodig > 1500 ? 'g' : nodig > 800 ? 'm' : 'k'; }
    function haal(i, m) {
      var z = Z[i - 1]; if (!z || !z.img) return null;
      var url = z.img[m], f = foto[url];
      if (!f) {
        f = foto[url] = new Image(); f.decoding = 'async';
        f.onload = function () { f.klaar = true; delete doek[i]; if (Math.round(pos) === i) toon = null; vraag(); };
        f.src = url;
      }
      return f.klaar ? f : null;
    }
    function beste(i) { var z = Z[i - 1]; return haal(i, maat(z)) || haal(i, 'k'); }
    function laad(i) { if (!zichtbaar || !W) return; [i, i + 1, i - 1].forEach(function (k) { if (Z[k - 1] && Z[k - 1].img) beste(k); }); [i + 2, i - 2].forEach(function (k) { haal(k, 'k'); }); }
    // waar het beeld ligt: het punt dat de wand zelf opgeeft, blijft in zicht
    function plek(z, w, h) {
      var s = Math.max(w / z.ar, h), ih = s, iw = s * z.ar;
      return [Math.min(0, Math.max(w - iw, w / 2 - iw * z.fx)), Math.min(0, Math.max(h - ih, h / 2 - ih * z.fy)), iw, ih];
    }
    // een zender op schermmaat, klaar om in repen te knippen
    function vel(i) {
      var z = Z[i - 1], d = doek[i];
      if (d && d.width === cv.width && d.height === cv.height) return d;
      var f = z.img ? beste(i) : null;
      d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
      var c = d.getContext('2d'); c.fillStyle = z.bg; c.fillRect(0, 0, d.width, d.height);
      if (z.img && !f) return d;
      if (f) { var p = plek(z, cv.width, cv.height); c.drawImage(f, p[0], p[1], p[2], p[3]); }
      doek[i] = d; volgorde = volgorde.filter(function (k) { return k !== i; }); volgorde.push(i);
      while (volgorde.length > 6) delete doek[volgorde.shift()];
      return d;
    }
    var tegel = null;
    function korrel() {
      if (tegel) return tegel;
      tegel = document.createElement('canvas'); tegel.width = tegel.height = 256;
      var x = tegel.getContext('2d'), d = x.createImageData(256, 256);
      for (var i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 235; d.data[i + 3] = Math.random() * 255; }
      x.putImageData(d, 0, 0); return tegel;
    }

    // ---- welke twee zenders hoor je, en hoe ver zit de naald ertussen ----
    function paar() {
      if (sprong) return sprong;
      var a = Math.min(N + 1, Math.floor(pos + 1e-6)), f = pos - a;
      if (f < 0.03) f = 0;
      if (f > 0.97) return { a: a + 1, b: a + 1, f: 0 };
      return { a: a, b: Math.min(N + 1, a + 1), f: f };
    }
    // draai je weg terwijl er een lus speelt, dan gaat dat beeld de ruis in, niet de still
    var bezig = false, gepakt = 0;
    function pak() {
      if (!film.classList.contains('aan') || film.readyState < 2) return;
      var i = +film.dataset.nr, z = Z[i - 1], d = document.createElement('canvas'); d.width = cv.width; d.height = cv.height;
      var p = plek(z, d.width, d.height); d.getContext('2d').drawImage(film, p[0], p[1], p[2], p[3]);
      doek[i] = d; gepakt = i;
    }
    function stoor(q) {
      var leeg = q.a > N && !q.f, aan = q.f || leeg;
      cv.style.opacity = aan ? 1 : 0;
      if (vol) vol.gain.setTargetAtTime(leeg ? 0.03 : Math.sin(Math.PI * q.f) * 0.05, ac.currentTime, 0.03);
      if (!aan) { bezig = false; if (gepakt) { delete doek[gepakt]; gepakt = 0; } return; }
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!bezig) { bezig = true; pak(); }
      var s = leeg ? 1 : Math.sin(Math.PI * q.f), rust = kalm();
      if (rust) ctx.drawImage(vel(q.f < 0.5 ? q.a : q.b), 0, 0);
      else {
        var y = 0, k = 0, amp = s * s * W * 0.22, A = vel(q.a), B = vel(q.b);
        while (y < H) {
          var r = REPEN[k++ % 400], h = Math.min(H - y, Math.ceil(r.h)), b = q.f > r.t ? B : A, dx = Math.round(r.d * amp);
          ctx.drawImage(b, 0, y, W, h, dx, y, W, h);
          if (dx) ctx.drawImage(b, 0, y, W, h, dx > 0 ? dx - W : dx + W, y, W, h);
          y += h;
        }
      }
      var t = korrel(), ox = rust ? 0 : Math.random() * 256, oy = rust ? 0 : Math.random() * 256;
      ctx.globalAlpha = leeg ? 0.3 : s * 0.24;
      for (var yy = -oy; yy < H; yy += 512) for (var xx = -ox; xx < W; xx += 768) ctx.drawImage(t, xx, yy, 768, 512);
      ctx.globalAlpha = 1;
    }

    // ---- alles naar het scherm ----
    function teken() {
      gevraagd = 0;
      var q = paar(), A = Z[q.a - 1], B = Z[q.b - 1], nu = q.f < 0.5 ? A : B, vast = q.f ? Math.pow(Math.abs(2 * q.f - 1), 0.8) : 1;
      // de inkt springt halverwege om en de grond springt mee, zodat tekst altijd leesbaar blijft
      var bg = q.f ? meng(A.bg, B.bg, q.f < 0.5 ? q.f * 0.5 : 0.5 + q.f * 0.5) : nu.bg, st = el.style;
      st.setProperty('--bg', bg); st.setProperty('--ink', nu.ink);
      spoor.style.transform = 'translate3d(' + (-pos * stap()) + 'px,0,0)';
      draai.style.setProperty('--hoek', ((pos - Math.round(pos)) * 360).toFixed(2) + 'deg');
      naam.style.fontVariationSettings = '"wdth" ' + Math.round(62 + 63 * vast);
      if (opt.balkkleur) opt.balkkleur(bg);
      if (toon !== nu) wissel(nu);
      stoor(q);
      if (q.a > N && !q.f && !loopt) sneeuw();
      clearTimeout(lt);
      if (!q.f && nu.lus && !kalm() && !zuinig && zichtbaar) lt = setTimeout(function () { speelLus(nu); }, 350);
      if (!q.f && opt.vast) opt.vast(nu);
    }
    function vraag() { if (!gevraagd) gevraagd = requestAnimationFrame(teken); }
    function wissel(z) {
      toon = z;
      naam.textContent = z.naam; el.style.setProperty('--n', z.naam.length); onder.textContent = z.onder;
      open.hidden = knop.hidden = !z.slug;
      if (z.slug) { open.href = knop.href = z.url; knop.textContent = z.open; open.setAttribute('aria-label', z.open + ': ' + z.naam); }
      knop2.hidden = !z.scenes; if (z.scenes) knop2.href = z.scenes;
      if (z.img && W) {
        var f = beste(z.nr), p = plek(z, W, H), u = f ? f.src : z.img.k;
        if (img.src !== u) img.src = u;
        img.style.objectPosition = film.style.objectPosition = p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px';
      }
      if (film.dataset.nr && film.dataset.nr !== String(z.nr)) { film.classList.remove('aan'); film.pause(); }
      namen.concat(balk).forEach(function (a, i) { var is = i % N === z.nr - 1; if (a.classList.contains('is') !== is) { a.classList.toggle('is', is); is ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); } });
      bereik.value = z.nr; bereik.setAttribute('aria-valuetext', z.naam);
    }
    function speelLus(z) {
      if (toon !== z) return;
      if (film.dataset.nr !== String(z.nr)) { film.dataset.nr = z.nr; film.src = z.lus; }
      film.muted = true;
      var p = film.play();
      if (p) p.then(function () { if (toon === z) film.classList.add('aan'); }).catch(function () {});
    }
    // op de vrije zender sneeuwt het, twaalf beelden per seconde
    function sneeuw() {
      var n = 0;
      (function lus() {
        if (pos < N + 0.97 || sprong || kalm() || !zichtbaar) { loopt = 0; return; }
        if (n++ % 5 === 0) stoor(paar());
        loopt = requestAnimationFrame(lus);
      })();
    }

    // ---- bewegen ----
    var raf = 0;
    function zet(p) { sprong = null; pos = klem(p, 1, N + 1); laad(Math.round(pos)); vraag(); }
    function ga(doel, dur) {
      cancelAnimationFrame(raf); doel = klem(Math.round(doel), 1, N + 1);
      var van = pos, d = doel - van; laad(doel);
      if (kalm() || Math.abs(d) < 0.001) { sprong = null; pos = doel; vraag(); return; }
      // ver weg: niet alles ertussen langs, maar in één keer door de ruis
      var ver = Math.abs(d) > 1.6, D = dur || Math.min(1500, 520 + Math.abs(d) * 70), t0 = performance.now(), a = Math.round(van);
      (function stapje(t) {
        var u = klem((t - t0) / D, 0, 1), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        sprong = ver && u < 1 ? { a: a, b: doel, f: e } : null;
        pos = u < 1 ? van + d * e : doel;
        cancelAnimationFrame(gevraagd); teken();
        if (u < 1) raf = requestAnimationFrame(stapje);
      })(t0);
    }
    function stil() { cancelAnimationFrame(raf); sprong = null; }
    function begin(e) {
      if (e.button || (e.target.closest && e.target.closest('input'))) return;
      stil();
      var x0 = e.clientX, p0 = pos, lx = x0, lt = performance.now(), v = 0; sleep = false;
      volg(e, function (m) {
        var dx = m.clientX - x0; if (!sleep && Math.abs(dx) < 5) return; sleep = true;
        var t = performance.now(); if (t > lt) v = 0.6 * v + 0.4 * ((m.clientX - lx) / (t - lt)); lx = m.clientX; lt = t;
        zet(p0 - dx / stap());
      }, function () {
        if (!sleep) { if (pos % 1) ga(pos); return; }
        var doel = pos - klem(v * 160 / stap(), -3, 3);
        if (Math.round(doel) === Math.round(p0) && Math.abs(pos - p0) > 0.22) doel = p0 + Math.sign(pos - p0);
        ga(doel, 420); setTimeout(function () { sleep = false; }, 60);
      });
    }
    beeld.addEventListener('pointerdown', begin); schaal.addEventListener('pointerdown', begin);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    open.addEventListener('click', function (e) { if (sleep) e.preventDefault(); });
    var p1 = 0;
    draaiknop(draai, function () { stil(); p1 = pos; }, function (som) { zet(p1 + som / (Math.PI * 0.66)); }, function () { ga(pos, 360); },
      function () { var n = Math.round(pos) + 1; ga(n > N + 1 ? 1 : n); });
    // een naam of een kleur: erheen draaien. staat hij al aan, dan is het een gewone link
    namen.concat(balk).forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (sleep) { e.preventDefault(); return; }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (pos === i % N + 1 && !sprong)) return;
        e.preventDefault(); ga(i % N + 1);
      });
    });
    bereik.addEventListener('input', function () { ga(+bereik.value); });
    function wiel(e) {
      var zij = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = zij ? e.deltaX : opt.voet ? 0 : e.deltaY;
      if (!d || e.ctrlKey) return;
      e.preventDefault(); if (e.deltaMode) d *= 24;
      stil(); zet(pos + d / 700); clearTimeout(wt); wt = setTimeout(function () { ga(pos, 360); }, 150);
    }
    beeld.addEventListener('wheel', wiel, { passive: false }); schaal.addEventListener('wheel', wiel, { passive: false });
    if (!opt.voet) $('.zk-band').addEventListener('wheel', wiel, { passive: false });

    // ---- de ruis tussen twee zenders, als je hem aanzet ----
    stem.addEventListener('click', function () {
      ruis = !ruis;
      if (ruis && !ac) {
        var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ac = new A();
        var b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.6;
        vol = ac.createGain(); vol.gain.value = 0; s.connect(f); f.connect(vol); vol.connect(ac.destination); s.start();
      }
      if (ac) ruis ? ac.resume() : ac.suspend();
      stem.textContent = ruis ? T.ruis_aan : T.ruis_uit; stem.setAttribute('aria-pressed', ruis); vraag();
    });

    var taal = $('.zk-taal'), o = L === 'en' ? 'nl' : 'en';
    try { taal.href = window.NUNKI_HREF(o); } catch (e) {}
    taal.addEventListener('click', function (e) {
      if (!window.NUNKI_SETLANG || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); window.NUNKI_SETLANG(o);
    });

    function meet() {
      var w = beeld.clientWidth, h = beeld.clientHeight; if (!w || (w === W && h === H)) return;
      W = w; H = h; breed = matchMedia('(min-width:760px)').matches; doek = {}; volgorde = []; toon = null; laad(Math.round(pos)); teken();
    }
    if (window.ResizeObserver) new ResizeObserver(meet).observe(beeld); addEventListener('resize', meet);
    if (opt.voet && window.IntersectionObserver) new IntersectionObserver(function (r) {
      zichtbaar = r[r.length - 1].isIntersecting; if (zichtbaar) { toon = null; laad(Math.round(pos)); vraag(); } else film.pause();
    }, { rootMargin: '900px 0px' }).observe(el);
    else zichtbaar = true;
    if (kalmMq.addEventListener) kalmMq.addEventListener('change', vraag);
    addEventListener('pageshow', function (e) { if (e.persisted) { toon = null; vraag(); } });
    meet();
    return { ga: ga, pos: function () { return pos; }, el: el, alles: function () { for (var i = 1; i <= N; i++) haal(i, 'k'); } };
  }

  var nrVan = function (slug) { for (var i = 0; i < N; i++) if (Z[i].slug === slug) return i + 1; return 0; };
  var slugIn = function (pad) { var d = pad.split('/').filter(Boolean); if (d[0] === 'en') d.shift(); return d[0] || ''; };

  // ---- de homepage ----
  var thuis = document.querySelector('[data-zoeker]');
  if (thuis) {
    var start = nrVan(decodeURIComponent(location.hash.slice(1)));
    // wie van een wand komt, vindt de naald nog op die wand
    if (!start) try { var r = new URL(document.referrer); if (r.origin === location.origin) start = nrVan(slugIn(r.pathname)); } catch (e) {}
    var kleur = document.querySelector('meta[name=theme-color]');
    var z = Zoeker(thuis, {
      start: start || N,
      balkkleur: function (c) { if (kleur && kleur.content !== c) kleur.content = c; document.documentElement.style.background = c; },
      vast: function (z) { if (!location.hash && z.nr === (start || N)) return; var h = z.slug ? '#' + z.slug : location.pathname + location.search; if (location.hash !== (z.slug ? h : '')) try { history.replaceState(history.state, '', h); } catch (e) {} }
    });
    window.NUNKI_ZOEKER = z;
    addEventListener('hashchange', function () { var n = nrVan(decodeURIComponent(location.hash.slice(1))); if (n && n !== Math.round(z.pos())) z.ga(n); });
    addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input'))) return;
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); z.ga(Math.round(z.pos()) + d); }
    });
    addEventListener('load', function () { setTimeout(z.alles, 1200); });
    return;
  }

  // ---- onder een wand ----
  if (document.documentElement.hasAttribute('data-geen-voet')) return;
  function voet() {
    var hier = nrVan(slugIn(location.pathname)), nav = document.createElement('nav');
    nav.className = 'nunki-nav'; nav.setAttribute('aria-label', T.verder);
    nav.style.cssText = 'display:block;position:relative;z-index:2;width:100%;height:min(100vh,760px);min-height:560px;background:' + Z[hier % N].bg;
    // een aanraking hier is niet voor de wand
    ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick'].forEach(function (t) { nav.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
    var s = nav.attachShadow({ mode: 'open' }), css = document.createElement('link'), doos = document.createElement('div');
    css.rel = 'stylesheet'; css.href = "/nav.css?v=d089c5"; doos.style.cssText = 'height:100%;visibility:hidden'; doos.innerHTML = VORM;
    s.appendChild(css); s.appendChild(doos);
    // een letter in een schaduwboom moet bij het document zelf bekend zijn
    try { var f = new FontFace('Archivo', 'url(' + "/fonts/archivo.woff2?v=510b81" + ') format("woff2")', { weight: '100 900', stretch: '62% 125%', display: 'swap' }); document.fonts.add(f); } catch (e) {}
    css.onload = function () { doos.style.visibility = ''; window.NUNKI_ZOEKER = Zoeker(doos.firstElementChild, { voet: true, start: hier % N + 1 }); };
    document.body.appendChild(nav);
    // staat de zoeker in beeld, dan gaan de leeslaag en het luidsprekertje van de wand aan de kant
    var st = document.createElement('style');
    st.textContent = 'html.nunki-voet :is(.nunki-lees,.nunki-snd,.nunki-tip){opacity:0!important;pointer-events:none!important}'; document.head.appendChild(st);
    var ver = 0, kijk = function () { ver = 0; document.documentElement.classList.toggle('nunki-voet', nav.getBoundingClientRect().top < innerHeight * 0.6); };
    addEventListener('scroll', function () { if (!ver) ver = requestAnimationFrame(kijk); }, { passive: true }); kijk();
  }
  if (document.body) voet(); else addEventListener('DOMContentLoaded', voet);
})();
