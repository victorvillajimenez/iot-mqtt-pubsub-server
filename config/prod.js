module.exports = {
  mqttHost: process.env.MQTT_HOST,
  mqttPort: process.env.MQTT_PORT || 8883, // TLS PORT / Transport Layer Security
  mqttProtocol: process.env.MQTT_PROTOCOL || 'mqtts', // MQTTS / Protocolo de comunicacion MQTT (Message Queuing Telemetry Transport Secured) con version encriptada TLS
  mqttUsername: process.env.MQTT_USERNAME,
  mqttPassword: process.env.MQTT_PASSWORD,
};
