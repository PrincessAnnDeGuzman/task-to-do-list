const SUPABASE_URL = 'https://eitrnmsphmrrhjhehnhc.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ByQQ_1sS8cqmoDGSdu3IwQ_npyzHRd5';

const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const todoSection = document.getElementById('todoSection');
const authSection = document.getElementById('authSection');
const todoList = document.getElementById('todoList');
const newTaskInput = document.getElementById('newTaskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const itemsLeft = document.getElementById('itemsLeft');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const filterBtns = document.querySelectorAll('.filter-btn');
const googleLoginBtn = document.getElementById('googleLoginBtn');
const githubLoginBtn = document.getElementById('githubLoginBtn');
const signOutBtn = document.getElementById('signOutBtn');

let currentUser = null;
let allTodos = [];
let currentFilter = 'all';

const showError = (message) => {
    let errorEl = document.getElementById('errorMessage');
    if (!errorEl) {
        errorEl = document.createElement('div');
        errorEl.id = 'errorMessage';
        errorEl.className = 'error-message';
        errorEl.textContent = message;
        todoSection.insertBefore(errorEl, todoList);
    }
    errorEl.textContent = message;
    errorEl.classList.add('visible');
    setTimeout(() => errorEl.classList.remove('visible'), 5000);
};

const hideError = () => {
    const errorEl = document.getElementById('errorMessage');
    if (errorEl) errorEl.classList.remove('visible');
};

const showLoading = () => {
    let overlay = document.getElementById('loadingOverlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i><p>Loading...</p></div>';
        document.body.appendChild(overlay);
    }
    overlay.style.display = 'flex';
};

const hideLoading = () => {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.style.display = 'none';
};

const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    currentUser = user;
    if (user) {
        authSection.classList.remove('active');
        todoSection.classList.add('active');
        await loadTodos();
    } else {
        authSection.classList.add('active');
        todoSection.classList.remove('active');
    }
};

const signInWithGoogle = async () => {
    showLoading();
    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.href,
            },
        });
        if (error) throw error;
    } catch (err) {
        showError(err.message || 'Failed to sign in with Google');
    } finally {
        hideLoading();
    }
};

const signInWithGitHub = async () => {
    showLoading();
    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'github',
            options: {
                redirectTo: window.location.href,
            },
        });
        if (error) throw error;
    } catch (err) {
        showError(err.message || 'Failed to sign in with GitHub');
    } finally {
        hideLoading();
    }
};

const signOut = async () => {
    showLoading();
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        currentUser = null;
        allTodos = [];
        authSection.classList.add('active');
        todoSection.classList.remove('active');
        renderTodos([]);
        updateItemsLeft(0);
    } catch (err) {
        showError(err.message || 'Failed to sign out');
    } finally {
        hideLoading();
    }
};

const loadTodos = async () => {
    showLoading();
    try {
        const { data, error } = await supabase
            .from('todos')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });

        if (error) throw error;
        allTodos = data || [];
        renderTodos(allTodos);
        updateItemsLeft(allTodos.filter(t => !t.completed).length);
    } catch (err) {
        showError(err.message || 'Failed to load tasks');
    } finally {
        hideLoading();
    }
};

const renderTodos = (todos) => {
    todoList.innerHTML = '';

    const filtered = todos.filter(todo => {
        if (currentFilter === 'active') return !todo.completed;
        if (currentFilter === 'completed') return todo.completed;
        return true;
    });

    if (filtered.length === 0) {
        const emptyState = document.createElement('li');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = '<i class="fas fa-inbox"></i><p>No tasks found. Add one to get started!</p>';
        todoList.appendChild(emptyState);
        return;
    }

    filtered.forEach(todo => {
        const li = document.createElement('li');
        li.className = 'todo-item';
        li.dataset.id = todo.id;

        const checkbox = document.createElement('div');
        checkbox.className = `todo-checkbox ${todo.completed ? 'checked' : ''}`;
        checkbox.innerHTML = todo.completed ? '<i class="fas fa-check"></i>' : '';
        checkbox.addEventListener('click', () => toggleTodo(todo));

        const text = document.createElement('span');
        text.className = `todo-text ${todo.completed ? 'completed' : ''}`;
        text.textContent = todo.title;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
        deleteBtn.title = 'Delete task';
        deleteBtn.addEventListener('click', () => deleteTodo(todo));

        li.appendChild(checkbox);
        li.appendChild(text);
        li.appendChild(deleteBtn);
        todoList.appendChild(li);
    });
};

const updateItemsLeft = (count) => {
    itemsLeft.textContent = `${count} item${count !== 1 ? 's' : ''} left`;
};

const addTodo = async () => {
    const title = newTaskInput.value.trim();
    if (!title) return;

    hideError();
    newTaskInput.disabled = true;

    try {
        const { data, error } = await supabase.from('todos').insert({
            title: title,
            completed: false,
            user_id: currentUser.id,
        });

        if (error) throw error;

        const newTodo = data[0];
        allTodos = [newTodo, ...allTodos];
        renderTodos(allTodos);
        updateItemsLeft(allTodos.filter(t => !t.completed).length);
        newTaskInput.value = '';
    } catch (err) {
        showError(err.message || 'Failed to add task');
    } finally {
        newTaskInput.disabled = false;
        newTaskInput.focus();
    }
};

const toggleTodo = async (todo) => {
    try {
        const { error } = await supabase
            .from('todos')
            .update({ completed: !todo.completed })
            .eq('id', todo.id);

        if (error) throw error;

        todo.completed = !todo.completed;
        renderTodos(allTodos);
        updateItemsLeft(allTodos.filter(t => !t.completed).length);
    } catch (err) {
        showError(err.message || 'Failed to update task');
    }
};

const deleteTodo = async (todo) => {
    try {
        const { error } = await supabase
            .from('todos')
            .delete()
            .eq('id', todo.id);

        if (error) throw error;

        allTodos = allTodos.filter(t => t.id !== todo.id);
        renderTodos(allTodos);
        updateItemsLeft(allTodos.filter(t => !t.completed).length);
    } catch (err) {
        showError(err.message || 'Failed to delete task');
    }
};

const clearCompleted = async () => {
    const completedTodos = allTodos.filter(t => t.completed);
    if (completedTodos.length === 0) return;

    try {
        const { error } = await supabase
            .from('todos')
            .delete()
            .in('id', completedTodos.map(t => t.id));

        if (error) throw error;

        allTodos = allTodos.filter(t => !t.completed);
        renderTodos(allTodos);
        updateItemsLeft(allTodos.filter(t => !t.completed).length);
    } catch (err) {
        showError(err.message || 'Failed to clear completed tasks');
    }
};

addTaskBtn.addEventListener('click', addTodo);

newTaskInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTodo();
});

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTodos(allTodos);
    });
});

clearCompletedBtn.addEventListener('click', clearCompleted);

googleLoginBtn.addEventListener('click', signInWithGoogle);
githubLoginBtn.addEventListener('click', signInWithGitHub);
signOutBtn.addEventListener('click', signOut);

supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        checkAuth();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    newTaskInput.focus();
});
