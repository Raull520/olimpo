import { createRouter, createWebHistory } from 'vue-router'
import Nexo from '../components/Nexo.vue'
import MuscleList from '../components/MuscleList.vue'
import ExerciseList from '../components/ExerciseList.vue'
import Profile from '../components/Profile.vue'
import Store from '../components/Store.vue'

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
  },
  {
    path: '/ejercicios/:id',
    name: 'Exercises',
    component: ExerciseList,
    props: true // Esto permite recibir el id como prop si lo deseas
  },
  {
    path: '/feats',
    name: 'Feats',
    component: () => import('../components/DailyFeats.vue')
  },
  {
    path: '/log-workout/:date',
    name: 'LogWorkout',
    component: () => import('../components/LogWorkout.vue'),
    props: true
  },
{
    path: '/profile',
    name: 'Profile',
    component: Profile
  },
{
    path: '/store',
    name: 'Store',
    component: Store
  }  
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router