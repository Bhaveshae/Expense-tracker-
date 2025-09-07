const API_URL = "http://localhost:5000/api";
let token = null;

async function signup() {
  const name = document.getElementById("signupName").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();

  const res = await fetch(`${API_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password })
  });
  const data = await res.json();
  if (!res.ok) {
    alert(data?.error || "Signup failed");
    return;
  }
  alert("Signup success, now login!");
}

async function login() {
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();

  if (res.ok && data.token) {
    token = data.token;
    document.getElementById("auth-section").style.display = "none";
    document.getElementById("dashboard").style.display = "block";
    document.getElementById("welcome").innerText = `Welcome, ${data.user.name}`;
  } else {
    alert(data?.error || "Login failed");
  }
}

async function createGroup() {
  const name = document.getElementById("groupName").value;

  const res = await fetch(`${API_URL}/groups`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ name })
  });
  const data = await res.json();
  alert("Group created with ID: " + data.id);
}

async function addExpense() {
  const groupId = document.getElementById("groupId").value;
  const amount = document.getElementById("amount").value;
  const description = document.getElementById("desc").value;

  if (!groupId || !amount || !description) {
    alert("Please fill all fields");
    return;
  }

  const res = await fetch(`${API_URL}/groups/${groupId}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ amount, description })
  });
  const data = await res.json();
  
  if (res.ok && data.description) {
    alert("Expense added: " + data.description);
  } else {
    alert(data?.error || "Failed to add expense");
  }
}

async function getBalance() {
  const groupId = document.getElementById("balanceGroupId").value;

  const res = await fetch(`${API_URL}/groups/${groupId}/balance`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  document.getElementById("balance").innerText =
    `Total Spent: ₹${data.total}\n\nExpenses:\n${data.expenses.map(e => `- ${e.description}: ₹${e.amount}`).join("\n")}`;
}