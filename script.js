// --- ВСТАВЬТЕ ВАШ КОНФИГ FIREBASE НИЖЕ (ВМЕСТО КОММЕНТАРИЯ) ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";

// !!! ЗАМЕНИТЕ ЭТОТ ОБЪЕКТ НА ВАШ ИЗ FIREBASE CONSOLE !!!
const firebaseConfig = {
  apiKey: "AIzaSyBufp4EQu5hLmZ6SfU5Y1NMyaofc1SkHsU",
  authDomain: "dasadaw-bdc57.firebaseapp.com",
  projectId: "dasadaw-bdc57",
  storageBucket: "dasadaw-bdc57.firebasestorage.app",
  messagingSenderId: "693545490646",
  appId: "1:693545490646:web:b272d20c5cf5526c605177",
  measurementId: "G-R784N1D0CF"
};
// !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

// Инициализация
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Админские данные (для проверки на фронтенде)
const ADMINS = {
    '4BD4LB3K': 'sjfidhak1231$_',
    'STTS': 'awdgadwgda12129_&^^1'
};

// --- Логика DOM элементов ---
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const loginEmailIn = document.getElementById('login-email');
const loginPassIn = document.getElementById('login-pass');
const errorMsg = document.getElementById('auth-error');
const adminControls = document.getElementById('admin-controls');
const projectsList = document.getElementById('projects-list');

// --- Функции входа ---

// Хелпер для создания email из логина (так как Firebase требует email)
function formatEmail(login) {
    // Если ввели email, оставляем как есть, если просто логин - добавляем домен
    return login.includes('@') ? login : `${login}@78team.com`;
}

async function handleLogin() {
    const login = loginEmailIn.value.trim();
    const pass = loginPassIn.value.trim();
    
    try {
        const email = formatEmail(login);
        await signInWithEmailAndPassword(auth, email, pass);
    } catch (error) {
        // Если это админский логин, но аккаунта еще нет в Firebase - создадим его автоматически при первой попытке
        if (ADMINS[login] && ADMINS[login] === pass) {
            try {
                const email = formatEmail(login);
                await createUserWithEmailAndPassword(auth, email, pass);
            } catch (createErr) {
                errorMsg.textContent = "Ошибка: " + createErr.message;
            }
        } else {
            errorMsg.textContent = "Неверный логин или пароль";
        }
    }
}

async function handleRegister() {
    const login = loginEmailIn.value.trim();
    const pass = loginPassIn.value.trim();
    
    // Запрещаем регистрировать админские ники обычным путем
    if (ADMINS[login]) {
        errorMsg.textContent = "Этот логин зарезервирован. Используйте 'Войти'.";
        return;
    }

    try {
        const email = formatEmail(login);
        await createUserWithEmailAndPassword(auth, email, pass);
    } catch (error) {
        errorMsg.textContent = error.message;
    }
}

// Кнопки
document.getElementById('login-btn').addEventListener('click', handleLogin);
document.getElementById('register-btn').addEventListener('click', handleRegister);
document.getElementById('logout-btn').addEventListener('click', () => signOut(auth));

// --- Основная логика приложения ---

let currentUser = null;
let isAdmin = false;

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        // Проверяем, является ли текущий email админским
        const loginPart = user.email.split('@')[0];
        isAdmin = ADMINS.hasOwnProperty(loginPart);

        // UI переключение
        authScreen.classList.add('hidden');
        appScreen.classList.remove('hidden');
        document.getElementById('user-display').textContent = `User: ${loginPart} ${isAdmin ? '(Admin)' : ''}`;

        // Показать кнопку админа
        if (isAdmin) {
            adminControls.classList.remove('hidden');
        } else {
            adminControls.classList.add('hidden');
        }

        // Загрузить проекты
        loadProjects();
    } else {
        currentUser = null;
        isAdmin = false;
        authScreen.classList.remove('hidden');
        appScreen.classList.add('hidden');
    }
});

// --- Работа с проектами (Firebase Firestore) ---

function loadProjects() {
    const q = query(collection(db, "projects"), orderBy("timestamp", "desc"));
    
    onSnapshot(q, (snapshot) => {
        projectsList.innerHTML = ''; // Очистка
        snapshot.forEach((doc) => {
            const data = doc.data();
            createProjectElement(data.text);
        });
        
        if (snapshot.empty) {
            projectsList.innerHTML = '<p style="text-align:center; color:#555">Проектов пока нет.</p>';
        }
    });
}

function createProjectElement(text) {
    const div = document.createElement('div');
    div.className = 'project-card';
    
    div.innerHTML = `
        <div class="project-text">${text}</div>
        <button class="copy-btn">Copy Project</button>
    `;

    // Логика копирования
    div.querySelector('.copy-btn').addEventListener('click', () => {
        navigator.clipboard.writeText(text).then(() => {
            const btn = div.querySelector('.copy-btn');
            const originalText = btn.textContent;
            btn.textContent = "Copied!";
            setTimeout(() => btn.textContent = originalText, 2000);
        });
    });

    projectsList.appendChild(div);
}

// --- Модальное окно (Добавление) ---
const modal = document.getElementById('create-modal');
const openModalBtn = document.getElementById('open-create-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const publishBtn = document.getElementById('publish-btn');
const newProjectText = document.getElementById('new-project-text');

openModalBtn.addEventListener('click', () => modal.classList.remove('hidden'));
closeModalBtn.addEventListener('click', () => modal.classList.add('hidden'));

publishBtn.addEventListener('click', async () => {
    const text = newProjectText.value;
    if (!text) return;

    if (isAdmin) {
        try {
            await addDoc(collection(db, "projects"), {
                text: text,
                author: currentUser.email,
                timestamp: serverTimestamp()
            });
            newProjectText.value = '';
            modal.classList.add('hidden');
        } catch (e) {
            alert("Ошибка при отправке: " + e.message);
        }
    }
});