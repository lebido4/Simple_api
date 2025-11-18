// server.js
const express = require('express');
const bodyParser = require('body-parser');
const mongodb = require('mongodb');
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
const mongoUrl = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/test";
mongodb.MongoClient.connect(mongoUrl, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(client => {
    const db = client.db(); // если в URI указан dbName, он используется; иначе "test"
    console.log("Connected to MongoDB");

    // GET /v1/contact - получить все контакты
    app.get("/v1/contact", (req, res) => {
      db.collection(CONTACTS_COLLECTION).find({}).toArray()
        .then(docs => res.status(200).json(docs))
        .catch(err => handleError(res, err.message, "Failed to get contacts."));
    });

    // POST /v1/contact - создать новый контакт
    app.post("/v1/contact", (req, res) => {
      const newContact = req.body;
      if (!newContact || (!newContact.name && !newContact.username && !newContact.email)) {
        return handleError(res, "Invalid user input", "Must provide contact with at least a name or email.", 400);
      }
      // Приводим поля к удобному виду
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

    // DELETE /v1/contact - удалить все контакты
    app.delete("/v1/contact", (req, res) => {
      db.collection(CONTACTS_COLLECTION).deleteMany({})
        .then(result => res.status(200).json({ deletedCount: result.deletedCount }))
        .catch(err => handleError(res, err.message, "Failed to delete contacts."));
    });

    // GET /v1/contact/:uid - получить контакт по id
    app.get("/v1/contact/:uid", (req, res) => {
      let id;
      try { id = new ObjectID(req.params.uid); } catch (e) {
        return handleError(res, "Invalid id", "Invalid contact id", 400);
      }
      db.collection(CONTACTS_COLLECTION).findOne({ _id: id })
        .then(doc => {
          if (!doc) return res.status(404).json({ error: "Contact not found" });
          res.status(200).json(doc);
        })
        .catch(err => handleError(res, err.message, "Failed to get contact."));
    });

    // PUT /v1/contact/:uid - обновить контакт по id
    app.put("/v1/contact/:uid", (req, res) => {
      let id;
      try { id = new ObjectID(req.params.uid); } catch (e) {
        return handleError(res, "Invalid id", "Invalid contact id", 400);
      }
      const updateDoc = req.body;
      // запрещаем менять _id напрямую
      delete updateDoc._id;
      db.collection(CONTACTS_COLLECTION).findOneAndUpdate(
        { _id: id },
        { $set: updateDoc },
        { returnOriginal: false }
      ).then(result => {
        if (!result.value) return res.status(404).json({ error: "Contact not found" });
        res.status(200).json(result.value);
      }).catch(err => handleError(res, err.message, "Failed to update contact."));
    });

    // DELETE /v1/contact/:uid - удалить контакт по id
    app.delete("/v1/contact/:uid", (req, res) => {
      let id;
      try { id = new ObjectID(req.params.uid); } catch (e) {
        return handleError(res, "Invalid id", "Invalid contact id", 400);
      }
      db.collection(CONTACTS_COLLECTION).deleteOne({ _id: id })
        .then(result => {
          if (result.deletedCount === 0) return res.status(404).json({ error: "Contact not found" });
          res.status(200).json({ deletedId: req.params.uid });
        })
        .catch(err => handleError(res, err.message, "Failed to delete contact."));
    });

    // Статический хостинг (опционально) — если вы собрали Angular в /client/dist
    const path = require('path');
    const distDir = process.env.DIST_DIR || path.join(__dirname, "client", "dist");
    app.use(express.static(distDir));
    // Любые другие запросы отдаём index.html (для SPA)
    app.get('*', (req, res, next) => {
      // Если API-запрос - пропускаем
      if (req.path.startsWith('/v1/')) return next();
      res.sendFile(path.join(distDir, 'index.html'), err => {
        if (err) next();
      });
    });

    // Запускаем сервер
    const port = process.env.PORT || 8080;
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  })
  .catch(err => {
    console.error("Failed to connect to MongoDB", err);
    process.exit(1);
  });
