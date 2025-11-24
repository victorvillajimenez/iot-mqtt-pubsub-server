const express = require('express');
const mqtt = require('mqtt');
const cors = require('cors');
const bodyParser = require('body-parser');
const keys = require('./config/keys');

// const char *channelTopic_heartbeat = "acme/commands/heartbeat"; // SUB
// const char *channelTopic_heartbeat_callback = "acme/commands/heartbeat/callback"; // PUB
const TOPIC_HEARTBEAT = 'acme/commands/heartbeat'; // PUB
const TOPIC_HEARTBEAT_CALLBACK = 'acme/commands/heartbeat/callback'; // SUB

// DYNAMIC TOPICS ACCORDING TO CELL, MACHINE OR SENSOR/ACTUATOR
// const char *channelTopic_sensor1 = "acme/cell35/ac1/temp1"; // PUB -> dynamic

const app = express();

const storeTopics = new Set();
let store = [];

const updateStore = (topic, messageTopic, dataStore) => {
  const idx = dataStore.findIndex(obj => obj.topic === topic);
  if (idx === -1) {
    console.log('Topic found in Topic-Store but not in Data-Store.');
    return dataStore;
  }
  if (idx === 0) {
    if (dataStore.length === 1) return [messageTopic];
    return [messageTopic, ...dataStore.sclice(1)];
  } else if (idx === dataStore.length - 1) {
    return [...dataStore.sclice(0, -1), messageTopic];
  }
  return [...dataStore.slice(0, idx), messageTopic, ...dataStore.sclice(idx + 1)];  
}

const isInteger = (str) => {
  const num = parseInt(str, 10); // Parse the string as a base-10 integer
  return !isNaN(num) && Number.isInteger(num) && String(num) === str;
};


const options = {
  host: keys.mqttHost,
  port: keys.mqttPort,
  protocol: keys.mqttProtocol,
  username: keys.mqttUsername,
  password: keys.mqttPassword,
};
const client = mqtt.connect(options);

client.on('connect', function () {
  console.log('connection established...');
  client.publish(TOPIC_HEARTBEAT, 'START_APP');
  client.subscribe(TOPIC_HEARTBEAT_CALLBACK);
  // client.publish('acme/cell35/ac1/commands', 'START_REGULATION')
});
client.on('error', function (error) {
  console.log(error);
});
client.on('message', function (channelTopic, message, packet) {
  data = message.toString();
  console.log('Message received: ', channelTopic, data, packet);
  if (channelTopic === TOPIC_HEARTBEAT_CALLBACK) {
    [topic, desirable, value, alive, status] = data.split(',');
    const newDataTopic = {topic, desirable, value, alive, status};
    if (storeTopics.has(topic)) {
      store = updateStore(topic, newDataTopic, store);
    } else {
      store = [newDataTopic, ...store];
      storeTopics.add(topic);
      client.subscribe(topic);
    }
  } else if (storeTopics.has(channelTopic)) {
    [topic, desirable, value, alive, status] = data.split(',');
    const newDataTopic = {topic, desirable, value, alive, status};
    console.log('Updating topic', topic, newDataTopic, store);
    store = updateStore(topic, newDataTopic, store);
  } else {
    console.log('Unkown Topic : ', topic);
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req,  res) => {
  // client.publish('acme/cell35/ac1/commands', '0',
  //   {qos: 2, retain: true, dup: false, cbStorePut: () => { console.log('Message is put into outgoingStore')},});
  console.log('Request to server /', store);
  const html = `
    <h2>
      This is an Restful API Server to send/receive information to/from MQTT Cloud Server and store data
    </h2>
  `;
  res.send(html);
});

// discover all things
app.get('/api/discover', (req, res) => {
  console.log('Discover...')
  const resData = { iot: store };
  res.json(resData);
});

app.post('/api/message', (req, res) => {
  console.log('New message...');
  console.log(req.body);
  if (!req.body) res.status(400);
  const { topic, desirable } = req.body;
  if (!topic || !desirable) res.status(400);
  if (!isInteger(desirable)) res.status(400);
  if (!storeTopics.has(topic)) res.status(404);
  client.publish(`${topic}/commands/set`, desirable);
  res.status(204);
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log('server listening on port ', PORT);
});
