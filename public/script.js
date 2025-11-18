const API_URL = '/v1/contact';

async function loadContacts() {
  const res = await fetch(API_URL);
  const contacts = await res.json();
  const list = document.getElementById('contacts');
  list.innerHTML = '';

  contacts.forEach(c => {
    const div = document.createElement('div');
    div.className = 'contact';
    div.innerHTML = `
      <h3>${c.name} (${c.email})</h3>
      <p>Телефон: ${c.phone?.mobile || '-'} | Раб.: ${c.phone?.work || '-'}</p>
      <button onclick="deleteContact('${c._id}')">Удалить</button>
      <button onclick="editContact('${c._id}')">Редактировать</button>
    `;
    list.appendChild(div);
  });
}

async function addContact() {
  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const mobile = document.getElementById('mobile').value;

  await fetch(API_URL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ name, email, phone: { mobile } })
  });

  loadContacts();
}

async function deleteContact(id) {
  await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
  loadContacts();
}

async function editContact(id) {
  const newName = prompt('Введите новое имя:');
  if (!newName) return;

  await fetch(`${API_URL}/${id}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ name: newName })
  });

  loadContacts();
}

loadContacts();
