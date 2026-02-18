import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'

const app = createApp(App)

// Inyectamos el router ANTES de montar la app
app.use(router)

app.mount('#app')