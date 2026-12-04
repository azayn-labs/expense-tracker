const { withStringsXml, AndroidConfig } = require('expo/config-plugins');

/** The full app name is too long for a launcher label. */
module.exports = (config) =>
  withStringsXml(config, (cfg) => {
    cfg.modResults = AndroidConfig.Strings.setStringItem(
      [{ $: { name: 'app_name' }, _: 'Azayn' }],
      cfg.modResults,
    );
    return cfg;
  });
