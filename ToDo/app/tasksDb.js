import AsyncStorage from "@react-native-async-storage/async-storage";

const TASKS_KEY = "mis_tareas_guardadas";

// Cargar tareas guardadas
export async function loadTasks() {
  try {
    const json = await AsyncStorage.getItem(TASKS_KEY);
    if (!json) return [];
    const tasks = JSON.parse(json);
    return Array.isArray(tasks) ? tasks : [];
  } catch (e) {
    console.log("Error cargando tareas:", e);
    return [];
  }
}

// Guardar tareas
export async function saveTasks(tasks) {
  try {
    const json = JSON.stringify(tasks);
    await AsyncStorage.setItem(TASKS_KEY, json);
  } catch (e) {
    console.log("Error guardando tareas:", e);
  }
}