import { createApp } from 'vue'
import './style.css'
import App from './App.vue'

document.documentElement.classList.add('js')
document.documentElement.dataset.world = 'home'
createApp(App).mount('#app')
