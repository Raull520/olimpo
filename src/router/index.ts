import { createRouter, createWebHistory } from 'vue-router'
import Nexo from '../components/Nexo.vue'
import MuscleList from '../components/MuscleList.vue'

const routes = [
  { 
    path: '/', 
    name: 'nexo', 
    component: Nexo 
  },
  { 
    path: '/muscles', 
    name: 'muscles', 
    component: MuscleList 
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router