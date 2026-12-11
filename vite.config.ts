import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ASSET_MAPPINGS = [
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902267741_5cdb9c41.jpg',
    destRelative: 'public/hero-bg.jpg',
    urlPath: '/hero-bg.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902578631_d4a7a4e5.jpg',
    destRelative: 'public/trips/hampta-pass/summit.jpg',
    urlPath: '/trips/hampta-pass/summit.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902578644_14101ec1.jpg',
    destRelative: 'public/trips/hampta-pass/meadow.jpg',
    urlPath: '/trips/hampta-pass/meadow.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902841722_b578fde7.jpg',
    destRelative: 'public/trips/chandratal-lake/shore.jpg',
    urlPath: '/trips/chandratal-lake/shore.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902842296_d7d20993.jpg',
    destRelative: 'public/trips/chandratal-lake/portrait.jpg',
    urlPath: '/trips/chandratal-lake/portrait.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796902842306_b5ca68b4.jpg',
    destRelative: 'public/trips/chandratal-lake/lake.jpg',
    urlPath: '/trips/chandratal-lake/lake.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903368458_a5b6a462.jpg',
    destRelative: 'public/trips/ghol-waterfall/ghol-1.jpg',
    urlPath: '/trips/ghol-waterfall/ghol-1.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903368462_c5ca3471.jpg',
    destRelative: 'public/trips/ghol-waterfall/ghol-2.jpg',
    urlPath: '/trips/ghol-waterfall/ghol-2.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903368478_d1609068.jpg',
    destRelative: 'public/trips/ghol-waterfall/ghol-3.jpg',
    urlPath: '/trips/ghol-waterfall/ghol-3.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903578760_7ea49743.jpg',
    destRelative: 'public/trips/kalavanti-durg/cliff-hand.jpg',
    urlPath: '/trips/kalavanti-durg/cliff-hand.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903578781_4b248881.jpg',
    destRelative: 'public/trips/kalavanti-durg/sunset.jpg',
    urlPath: '/trips/kalavanti-durg/sunset.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903578781_8d78632a.jpg',
    destRelative: 'public/trips/kalavanti-durg/summit-group.jpg',
    urlPath: '/trips/kalavanti-durg/summit-group.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903578803_52e8d840.jpg',
    destRelative: 'public/trips/kalavanti-durg/smarak.jpg',
    urlPath: '/trips/kalavanti-durg/smarak.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903838192_3af4f5a5.jpg',
    destRelative: 'public/trips/hadimba-temple/courtyard.jpg',
    urlPath: '/trips/hadimba-temple/courtyard.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903838252_a37f38d3.jpg',
    destRelative: 'public/trips/hadimba-temple/temple-front.jpg',
    urlPath: '/trips/hadimba-temple/temple-front.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903838272_c2214c6a.jpg',
    destRelative: 'public/trips/hadimba-temple/cedar-forest.jpg',
    urlPath: '/trips/hadimba-temple/cedar-forest.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903902492_2680b615.jpg',
    destRelative: 'public/trips/delhi-fort/red-fort-1.jpg',
    urlPath: '/trips/delhi-fort/red-fort-1.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796903902506_0958059c.jpg',
    destRelative: 'public/trips/delhi-fort/red-fort-2.jpg',
    urlPath: '/trips/delhi-fort/red-fort-2.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906409843_68558637.jpg',
    destRelative: 'public/trips/diveagar-beach/rocks-1.jpg',
    urlPath: '/trips/diveagar-beach/rocks-1.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906409848_dbd2e88e.jpg',
    destRelative: 'public/trips/diveagar-beach/promenade.jpg',
    urlPath: '/trips/diveagar-beach/promenade.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906409854_616342ba.jpg',
    destRelative: 'public/trips/diveagar-beach/shore-waves.jpg',
    urlPath: '/trips/diveagar-beach/shore-waves.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906443065_419134f6.jpg',
    destRelative: 'public/trips/Raigad-fort/meghadambari-night.jpg',
    urlPath: '/trips/Raigad-fort/meghadambari-night.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906443070_82b5c0b4.jpg',
    destRelative: 'public/trips/Raigad-fort/dawn-citadel.jpg',
    urlPath: '/trips/Raigad-fort/dawn-citadel.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906443079_84e262ff.jpg',
    destRelative: 'public/trips/Raigad-fort/mahadarwaja-celebration.jpg',
    urlPath: '/trips/Raigad-fort/mahadarwaja-celebration.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906512365_e6f6774f.jpg',
    destRelative: 'public/trips/lonavla/expressway-glow.jpg',
    urlPath: '/trips/lonavla/expressway-glow.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906512374_1b5a6ff4.jpg',
    destRelative: 'public/trips/lonavla/ghat-overlook.jpg',
    urlPath: '/trips/lonavla/ghat-overlook.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906547689_afb03b5f.jpg',
    destRelative: 'public/trips/pabe-ghat/sunset-sun.jpg',
    urlPath: '/trips/pabe-ghat/sunset-sun.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906547698_3c30a1ec.jpg',
    destRelative: 'public/trips/pabe-ghat/ridge-twilight.jpg',
    urlPath: '/trips/pabe-ghat/ridge-twilight.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906591023_ae04de3f.jpg',
    destRelative: 'public/trips/vasundhara-waterfall/rain-road.jpg',
    urlPath: '/trips/vasundhara-waterfall/rain-road.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906591034_05b5f74b.jpg',
    destRelative: 'public/trips/vasundhara-waterfall/forest-dogs.jpg',
    urlPath: '/trips/vasundhara-waterfall/forest-dogs.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906591044_7f079194.jpg',
    destRelative: 'public/trips/vasundhara-waterfall/canopy-trail.jpg',
    urlPath: '/trips/vasundhara-waterfall/canopy-trail.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906591053_8dec2cb2.jpg',
    destRelative: 'public/trips/vasundhara-waterfall/cascade-curtain.jpg',
    urlPath: '/trips/vasundhara-waterfall/cascade-curtain.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906809443_1c808250.jpg',
    destRelative: 'public/trips/kalu-waterfall/kalu-overlook.jpg',
    urlPath: '/trips/kalu-waterfall/kalu-overlook.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906819946_66eb4240.jpg',
    destRelative: 'public/trips/nanemachi-waterfall/nanemachi-cliff.jpg',
    urlPath: '/trips/nanemachi-waterfall/nanemachi-cliff.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906851864_2ba7c961.jpg',
    destRelative: 'public/trips/lingana-fort/pinnacle-solo.jpg',
    urlPath: '/trips/lingana-fort/pinnacle-solo.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906851881_56659d1d.jpg',
    destRelative: 'public/trips/lingana-fort/friends-ledge.jpg',
    urlPath: '/trips/lingana-fort/friends-ledge.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906851895_e27e90e7.jpg',
    destRelative: 'public/trips/lingana-fort/ridge-reach.jpg',
    urlPath: '/trips/lingana-fort/ridge-reach.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906956478_6cf3b17b.jpg',
    destRelative: 'public/trips/tung-fort/mist-arms.jpg',
    urlPath: '/trips/tung-fort/mist-arms.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906956485_dfe2c8b1.jpg',
    destRelative: 'public/trips/tung-fort/fog-ledge.jpg',
    urlPath: '/trips/tung-fort/fog-ledge.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796906956502_4b842503.jpg',
    destRelative: 'public/trips/tung-fort/gateway-crew.jpg',
    urlPath: '/trips/tung-fort/gateway-crew.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907045062_636fdb75.jpg',
    destRelative: 'public/trips/madheghat-waterfall/rappelling-base.jpg',
    urlPath: '/trips/madheghat-waterfall/rappelling-base.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907065746_ec7061bf.jpg',
    destRelative: 'public/trips/madheghat-waterfall/cliff-edge.jpg',
    urlPath: '/trips/madheghat-waterfall/cliff-edge.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907504406_54691168.jpg',
    destRelative: 'public/trips/lingya-ghat/spire-mist.jpg',
    urlPath: '/trips/lingya-ghat/spire-mist.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907504417_d17ccfb4.jpg',
    destRelative: 'public/trips/lingya-ghat/waterfall-mist.jpg',
    urlPath: '/trips/lingya-ghat/waterfall-mist.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907504423_d35f69a0.jpg',
    destRelative: 'public/trips/lingya-ghat/friends-rain.jpg',
    urlPath: '/trips/lingya-ghat/friends-rain.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907504427_58c8ec42.jpg',
    destRelative: 'public/trips/lingya-ghat/rock-pillar.jpg',
    urlPath: '/trips/lingya-ghat/rock-pillar.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907533510_a996c56c.jpg',
    destRelative: 'public/trips/rajgad-fort/dawn-silhouette.jpg',
    urlPath: '/trips/rajgad-fort/dawn-silhouette.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907533531_7be2363c.jpg',
    destRelative: 'public/trips/rajgad-fort/suvela-walk.jpg',
    urlPath: '/trips/rajgad-fort/suvela-walk.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907533550_87793577.jpg',
    destRelative: 'public/trips/rajgad-fort/suvela-machi.jpg',
    urlPath: '/trips/rajgad-fort/suvela-machi.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907533563_de6295e6.jpg',
    destRelative: 'public/trips/rajgad-fort/fort-rampart.jpg',
    urlPath: '/trips/rajgad-fort/fort-rampart.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907590097_268de24d.jpg',
    destRelative: 'public/trips/secret-waterfall/arms-wide.jpg',
    urlPath: '/trips/secret-waterfall/arms-wide.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907590130_09e9b53f.jpg',
    destRelative: 'public/trips/secret-waterfall/still-moment.jpg',
    urlPath: '/trips/secret-waterfall/still-moment.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907590142_3a22fed4.jpg',
    destRelative: 'public/trips/secret-waterfall/forest-canopy.jpg',
    urlPath: '/trips/secret-waterfall/forest-canopy.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907609330_6effc427.jpg',
    destRelative: 'public/trips/kumbhe-waterfall/valley-edge.jpg',
    urlPath: '/trips/kumbhe-waterfall/valley-edge.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907609471_3f98911c.jpg',
    destRelative: 'public/trips/kumbhe-waterfall/mist-drop.jpg',
    urlPath: '/trips/kumbhe-waterfall/mist-drop.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907906928_cca90bac.jpg',
    destRelative: 'public/trips/kalu-waterfall/canyon-back.jpg',
    urlPath: '/trips/kalu-waterfall/canyon-back.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907906940_1b548e7a.jpg',
    destRelative: 'public/trips/kalu-waterfall/canyon-view.jpg',
    urlPath: '/trips/kalu-waterfall/canyon-view.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907906951_6be3e64a.jpg',
    destRelative: 'public/trips/kalu-waterfall/canyon-portrait.jpg',
    urlPath: '/trips/kalu-waterfall/canyon-portrait.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907946671_bee70197.jpg',
    destRelative: 'public/trips/ghangad-fort/nedhe-cleft.jpg',
    urlPath: '/trips/ghangad-fort/nedhe-cleft.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907946672_499f578a.jpg',
    destRelative: 'public/trips/ghangad-fort/bastion-ledge.jpg',
    urlPath: '/trips/ghangad-fort/bastion-ledge.jpg',
  },
  {
    source:
      'C:/Users/Admin/.gemini/antigravity/brain/d92f65e8-b632-4d7a-9488-6923db83dde3/.user_uploaded/media_1796907946685_98657579.jpg',
    destRelative: 'public/trips/ghangad-fort/cleft-flag.jpg',
    urlPath: '/trips/ghangad-fort/cleft-flag.jpg',
  },
];

function syncUploadedAssets() {
  for (const item of ASSET_MAPPINGS) {
    const destPath = path.resolve(__dirname, item.destRelative);
    if (!fs.existsSync(destPath) && fs.existsSync(item.source)) {
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(item.source, destPath);
    }
  }
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'sync-uploaded-travel-assets',
      config() {
        syncUploadedAssets();
      },
      buildStart() {
        syncUploadedAssets();
      },
      configureServer(server) {
        syncUploadedAssets();
        server.middlewares.use((req, res, next) => {
          const cleanUrl = (req.url || '').split('?')[0];
          const match = ASSET_MAPPINGS.find((m) => m.urlPath === cleanUrl);
          if (match) {
            const destPath = path.resolve(__dirname, match.destRelative);
            const fileToServe = fs.existsSync(destPath) ? destPath : match.source;
            if (fs.existsSync(fileToServe)) {
              res.setHeader(
                'Content-Type',
                cleanUrl.endsWith('.heif') ? 'image/heif' : 'image/jpeg'
              );
              fs.createReadStream(fileToServe).pipe(res);
              return;
            }
          }
          next();
        });
      },
    },
  ],
});
