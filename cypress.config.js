import { defineConfig } from "cypress";
import { configureVisualRegression } from 'cypress-visual-regression';
import dynamicConfig from './tests/cypress/support/dynamicConfig.js'

export default defineConfig({
  defaultCommandTimeout: 5000,
  experimentalMemoryManagement: true,
  numTestsKeptInMemory: 0,
  retries: 2,
  e2e: {
    baseUrl: process.env.ROOT_URL ? process.env.ROOT_URL : 'http://localhost:3000',
    blockHosts: ["*google-analytics.com"],
    experimentalStudio: true,
    projectId: process.env.CYPRESS_PROJECT_ID,
    specPattern: "tests/cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    supportFile: "tests/cypress/support/e2e.js",
    viewportWidth: 1600,
    viewportHeight: 900,
    //Prevent huge amount of time on reloading page
    testIsolation: true,
    // pageLoadTimeout: 1024*1024*1024,
    setupNodeEvents(on, config) {
      configureVisualRegression(on)
      // Headless browsers default to a 1280x720 window, which is smaller than the
      // 1600x900 viewport. That scales the app down and makes element screenshots
      // crop outside the captured image (negative Buffer size). Use a larger window.
      on('before:browser:launch', (browser = {}, launchOptions) => {
        const width = 1920
        const height = 1080
        if (browser.name === 'electron') {
          launchOptions.preferences.width = width
          launchOptions.preferences.height = height
        } else if (browser.family === 'chromium') {
          launchOptions.args.push(`--window-size=${width},${height}`)
        } else if (browser.family === 'firefox') {
          launchOptions.args.push(`--width=${width}`, `--height=${height}`)
        }
        return launchOptions
      })
      return dynamicConfig(config)
    },
    expose: {
      visualRegressionType: 'regression',
      visualRegressionBaseDirectory: 'tests/cypress/screenshots/mapsviewer.cy.js/base',
      visualRegressionDiffDirectory: 'tests/cypress/screenshots/diff',
      visualRegressionGenerateDiff: 'always',
      visualRegressionFailSilently: true,
    },
    env: {
      PORTAL_API: process.env.PORTAL_API_HOST ? process.env.PORTAL_API_HOST : 'https://sparc-api.herokuapp.com',
      // databrowser.js
      PAGE_LIMIT: process.env.PAGE_LIMIT ? process.env.PAGE_LIMIT : '20',
      SEARCH_KEYWORDS: process.env.SEARCH_KEYWORDS ? process.env.SEARCH_KEYWORDS : 'Spine, Neck',
      FILTER_FACETS: process.env.FILTER_FACETS ? process.env.FILTER_FACETS : 'Human, Heart',
      // datasets.js
      DATASET_IDS: process.env.DATASET_IDS ? process.env.DATASET_IDS : '54, 117, 226, 385, 444',
      // mapsviewer.js
      TAXON_MODELS: process.env.TAXON_MODELS ? process.env.TAXON_MODELS : 'Rat, Pig',
      SEARCH_IN_MAP: process.env.SEARCH_IN_MAP ? process.env.SEARCH_IN_MAP : 'Heart',
      SCAFFOLD_DATASET_IDS: process.env.SCAFFOLD_DATASET_IDS ? process.env.SCAFFOLD_DATASET_IDS : '100, 103',
      // crossOriginIsolation.js
      SIMULATION_FILE_URL: process.env.SIMULATION_FILE_URL
        ? process.env.SIMULATION_FILE_URL
        : '/datasets/file/135/8?path=files/primary/simulation.omex',
    }
  },
  fixturesFolder: "tests/cypress/fixtures",
  screenshotsFolder: "tests/cypress/screenshots",
  videosFolder: "tests/cypress/videos",
  downloadsFolder: "tests/cypress/downloads",
});
