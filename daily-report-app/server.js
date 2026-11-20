// Compatibility entry for the existing Windows startup registration.
const service = require('./web/server');

if (require.main === module) {
  service.startServer().catch(error => {
    console.error('Server startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = service;
