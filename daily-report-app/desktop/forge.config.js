const { version } = require('./package.json');

module.exports = {
  packagerConfig: {
    asar: true,
    prune: false,
    executableName: 'DailyReport',
    download: {
      mirrorOptions: {
        mirror: 'https://npmmirror.com/mirrors/electron/'
      }
    },
    ignore: [
      /^\/(?!package\.json$|server\.js$|electron(?:\/|$)|public(?:\/|$))/,
      /(?:\.log)$/
    ]
  },
  makers: [
    {
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'daily_report_app',
        setupExe: `DailyReport-${version}-Setup.exe`
      }
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32']
    }
  ]
};
