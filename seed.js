const mongodb = require('mongodb');
const MongoClient = mongodb.MongoClient;

const contacts = [
  { name: "Семён", email: "ivan@example.com", phone: { mobile: "+79990001122" } },
  { name: "Зарипов", email: "petr@example.com", phone: { mobile: "+79995556677" } },
  { name: "Сын маминой подруги", email: "anna@example.com", phone: { mobile: "+79991112233", work: "123-45-67" } }
];

const url = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/test";

MongoClient.connect(url, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(client => {
    const db = client.db();
    return db.collection('contacts').deleteMany({})
      .then(() => db.collection('contacts').insertMany(contacts))
      .then(result => {
        console.log(`${result.insertedCount} contacts inserted`);
        client.close();
      });
  })
  .catch(err => console.error(err));
