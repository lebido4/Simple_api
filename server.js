require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const mongodb = require('mongodb');
const path = require('path');

const ObjectID = mongodb.ObjectID;
const CONTACTS_COLLECTION = "contacts";

const app = express();
app.use(bodyParser.json());
app.use(express.static("public"));

// простой обработчик ошибок
function handleError(res, reason, message, code) {
  console.error("ERROR: " + reason);
  res.status(code || 500).json({ "error": message });
}

// Подключаемся к MongoDB перед запуском сервера
const mongoUrl = process.env.MONGODB_URI;
console.log("MONGO_URL:", mongoUrl); // <- убедись, что тут не undefined

mongodb.MongoClient.connect(mongoUrl, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(client => {
    const db = client.db(); 
    console.log("Connected to MongoDB");

    app.get("/v1/contact", (req, res) => {
      db.collection(CONTACTS_COLLECTION).find({}).toArray()
        .then(docs => res.status(200).json(docs))
        .catch(err => handleError(res, err.message, "Failed to get contacts."));
    });

    app.post("/v1/contact", (req, res) => {
      const newContact = req.body;
      if (!newContact || (!newContact.name && !newContact.username && !newContact.email)) {
        return handleError(res, "Invalid user input", "Must provide contact with at least a name or email.", 400);
      }
      const doc = {
        name: newContact.name || newContact.username || "",
        email: newContact.email || "",
        phone: newContact.phone || { mobile: "", work: "" },
        createdAt: new Date()
      };
      db.collection(CONTACTS_COLLECTION).insertOne(doc)
        .then(result => res.status(201).json(result.ops[0]))
        .catch(err => handleError(res, err.message, "Failed to create new contact."));
    });

    // Другие маршруты остаются без изменений...

    // Статический хостинг SPA
    const distDir = process.env.DIST_DIR || path.join(__dirname, "client", "dist");
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/v1/')) return next();
      res.sendFile(path.join(distDir, 'index.html'), err => { if (err) next(); });
    });

    const port = process.env.PORT || 8080;
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch(err => {
    console.error("Failed to connect to MongoDB", err);
    process.exit(1);
  });
