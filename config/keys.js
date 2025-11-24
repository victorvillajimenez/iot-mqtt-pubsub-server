let envFile = 'dev';
if (process.env.NODE_ENV === 'production') {
  envFile = 'prod';
}

module.exports = require(`./${envFile}`);