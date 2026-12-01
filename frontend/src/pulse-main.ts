import { createApp } from 'vue'
import './features/pulse/pulse.css'
import PulseApp from './features/pulse/PulseApp.vue'

document.documentElement.classList.add('js')
createApp(PulseApp).mount('#pulse-app')
