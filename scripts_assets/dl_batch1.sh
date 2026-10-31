#!/bin/bash
cd /Users/rentamac/Documents/phantom/assets/raw/audio
UA="PhantomArtProject/1.0"
g(){ curl -sL -A "$UA" --retry 3 -o "$1" "$2"; echo "$1 $(stat -f %z "$1")"; }
g faust_jewel-song_geraldine-farrar_1909_victor_PD-US.flac "https://archive.org/download/78_air-des-bijoux_geraldine-farrar-gounod_gbia7041716a/AIR%20DES%20BIJOUX%20-%20GERALDINE%20FARRAR%20-%20Gounod.flac"
g faust_jewel-song_marcella-sembrich_1906_victor_PD-US.flac "https://archive.org/download/78_air-des-bijoux-jewel-song_marcella-sembrich-victor-orchestra-gounod_gbia0518280a/Air%20des%20bijoux%20%28Jewel%20Song%29%20-%20Marcella%20Sembrich.flac"
g faust_jewel-song_edith-mason_1925_brunswick_PD-US.mp3 "https://archive.org/download/edith-mason-charles-gounod-faust-airdes-bijoux-brunswick-50080/EdithMasonCharlesGounod%2CFaust%2CAirdesBijoux%2CBrunswick50080.mp3"
g faust_jewel-song_florence-macbeth_1924_columbia_PD-US.mp3 "https://archive.org/download/florence-macbeth-faust-air-des-bijoux-columbia-65028-d-enregistre-le-10-mars-1924/Florence%20Macbeth%20-%20Faust%20-%20Air%20des%20Bijoux%20-%20Columbia%2065028-D%20enregistr%C3%A9%20le%2010%20mars%201924.mp3"
g faust_waltz_philadelphia-stokowski_1923_victor_PD-US.flac "https://archive.org/download/78_faustwaltz-from-kermesse-scene-act-2_philadelphia-symphony-orchestra-gounod-leop_gbia0461029a/Faust%E2%80%93Waltz%20from%20Kermess%20-%20Philadelphia%20Symphony%20Orchestra.flac"
g faust_waltz_peerless-orchestra_1917_edison_PD-US.flac "https://archive.org/download/edison-80353_01_5352/cusb_ed_80353_01_5352_0f.flac"
g faust_ballet-music_edison-concert-band_1913_edison_PD-US.flac "https://archive.org/download/edison-50154_01_2610/cusb_ed_50154_01_2610_0b.flac"
g marionette_funeral-march_victor-symphony-pasternack_1922_PD-US.mp3 "https://archive.org/download/loc-jukebox-62411-funeral-march-of-a-marionette/jukebox-62411_funeral-march-of-a-marionette.mp3"
g marionette_funeral-march_new-queens-hall-orch_1919_PD-US.flac "https://archive.org/download/78_funeral-march-of-a-marionette_new-queens-hall-orchestra/L_1379_76531.flac"
g barcarolle_gluck-homer_1914_victor_PD-US.flac "https://archive.org/download/78_tales-of-hoffman---barcarolle-contes-dhoffmann_alma-gluck-louise-homer-j.-offenb_gbia0012689a/Tales%20of%20Hoffman%20-%20Barcarolle%20%28Contes%20d%27Hoffm%20-%20Alma%20Gluck.flac"
g barcarolle_american-symphony-orch_1923_edison_PD-US.flac "https://archive.org/download/edison-80178_01_4411/cusb_ed_80178_01_4411_0f.flac"
