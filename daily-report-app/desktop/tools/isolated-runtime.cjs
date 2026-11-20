// Test-only port injection keeps production source and the live service untouched.
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const service = require(path.join(root, process.env.REPORT_TEST_ENTRY));
const testPort = Number(process.env.REPORT_TEST_PORT);
const listen = service.server.listen.bind(service.server);
service.server.listen = function(port, ...args) {
  return listen(port === 3456 ? testPort : port, ...args);
};
service.PORT = testPort;

if (process.versions.electron) {
  require('../electron/main');
} else {
  service.startServer().then(() => {
    if (process.send) process.send({ port: service.server.address().port });
  }).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
