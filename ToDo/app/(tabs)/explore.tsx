import React, { useState, useEffect } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { loadTasks, saveTasks } from "../tasksDb";

// ====== COLORES ======
const ACCENT = "#7A2FFF";
const BG = "#0E0D2B";
const CARD = "#1A1A3C";
const SUB = "#141332";

// ====== CALENDARIO EN ESPAÑOL ======
LocaleConfig.locales["es"] = {
  monthNames: [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ],
  monthNamesShort: [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ],
  dayNames: [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ],
  dayNamesShort: ["D", "L", "M", "X", "J", "V", "S"],
  today: "Hoy",
};
LocaleConfig.defaultLocale = "es";

// ====== UTILS ======
function two(n: number | string) {
  return n.toString().padStart(2, "0");
}

function formatDateOnly(d?: Date) {
  if (!d) return "";
  return d.toLocaleDateString("es-ES", {
    weekday: "short",
    day: "2-digit",
    month: "long",
  });
}

function formatDateWithTime(d?: Date) {
  if (!d) return "";
  const datePart = formatDateOnly(d);
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = ((h + 11) % 12) + 1;
  const ampm = h >= 12 ? "AM" : "PM";
  return `${datePart} · ${two(h12)}:${two(m)} ${ampm}`;
}

const CATEGORIES = ["Sin Categoria", "Personal", "Trabajo", "Diario"];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // ====== ESTADO TAREAS (para guardar en AsyncStorage) ======
  const [tasks, setTasks] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadTasks().then((loadedTasks) => {
      setTasks(loadedTasks || []);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return; // 👈 evita borrar BD antes de cargar
    saveTasks(tasks);
  }, [tasks, loaded]);

  // ====== ESTADO CABECERA CALENDARIO ======
  const [currentDate, setCurrentDate] = useState(new Date());
  const formattedMonth = currentDate.toLocaleString("es-ES", { month: "long" });
  const formattedYear = currentDate.getFullYear();

  const handlePrevMonth = () => {
    const prev = new Date(currentDate);
    prev.setMonth(currentDate.getMonth() - 1);
    setCurrentDate(prev);
  };

  const handleNextMonth = () => {
    const next = new Date(currentDate);
    next.setMonth(currentDate.getMonth() + 1);
    setCurrentDate(next);
  };

  // ====== SELECCIÓN DE DÍA ======
  const [selected, setSelected] = useState(""); // "YYYY-MM-DD"

  // ====== FORMULARIO ======
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("Sin Categoria");
  const [modalVisible, setModalVisible] = useState(false);

  // Fecha / Hora
  const [dueAt, setDueAt] = useState<Date | undefined>(undefined);
  const [hasTime, setHasTime] = useState(false); // para saber si ya tiene hora asignada

  // Time picker
  const [timeModal, setTimeModal] = useState(false);
  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);
  const [ampm, setAmpm] = useState<"AM" | "PM">("AM");


  // ====== ABRIR FORMULARIO DESDE EL CALENDARIO ======
  const handleCreateTask = () => {
    if (!selected) return;

    const [y, m, d] = selected.split("-").map((n) => parseInt(n, 10));
    const onlyDate = new Date(y, m - 1, d, 0, 0, 0, 0); // sin hora
    setDueAt(onlyDate);
    setHasTime(false);
    
    setTitulo("");
    setDescripcion("");
    setSelectedCategory("Sin Categoria");

    setMostrarFormulario(true);
  };

  // ====== GUARDAR TAREA ======
  const onSave = () => {
    const t = titulo.trim();
    if (!t || !dueAt) return;

    const newTask: any = {
      id: Date.now().toString(),
      title: t,
      description: descripcion.trim(),
      category: selectedCategory,
      subtasks: [], // ya no usamos, pero TasksScreen lo espera
      dueAt: dueAt ? dueAt.toISOString() : null,
    };

    setTasks((prev) => [...prev, newTask]);
    setMostrarFormulario(false);

    // 👇 Volver a la pantalla principal para ver la tarea
    router.push("/");
  };

  // ====== TIME MODAL ======
  const openTimeModal = () => {
    if (!dueAt && !selected) return;

    const base = dueAt ?? new Date();
    let h = base.getHours();
    const m = base.getMinutes();
    const isPM = h >= 12;
    const h12 = ((h + 11) % 12) + 1;

    setHour(h12);
    setMinute(m);
    setAmpm(isPM ? "PM" : "AM");
    setTimeModal(true);
  };

  const onTimeCancel = () => setTimeModal(false);

  const onTimeDone = () => {
    const base = dueAt ?? new Date();
    const y = base.getFullYear();
    const m = base.getMonth();
    const d = base.getDate();

    const h24 = ampm === "PM" ? (hour % 12) + 12 : hour % 12;
    const finalDate = new Date(y, m, d, h24, minute, 0, 0);
    setDueAt(finalDate);
    setHasTime(true);

    setTimeModal(false);
  };

  // ====== TEXTO DEL CHIP (FECHA / FECHA+HORA) ======
  const chipText = dueAt
    ? hasTime
      ? formatDateWithTime(dueAt)
      : formatDateOnly(dueAt)
    : "";

  return (
  <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      {/* ENCABEZADO SUPERIOR */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.dropdownButton}>
            <Ionicons name="chevron-down-outline" size={16} color="#fff" />
          </TouchableOpacity>

          <View style={{ alignItems: "center" }}>
            <Text style={styles.headerYear}>{formattedYear}</Text>
            <Text style={styles.headerMonth}>
              {formattedMonth.charAt(0).toUpperCase() + formattedMonth.slice(1)}
            </Text>
          </View>

          <View style={styles.headerArrows}>
            <TouchableOpacity onPress={handlePrevMonth}>
              <Ionicons name="chevron-back-outline" size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleNextMonth}>
              <Ionicons name="chevron-forward-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* CALENDARIO */}
      <Calendar
        current={currentDate.toISOString().split("T")[0]}
        onDayPress={(day) => setSelected(day.dateString)}
        markedDates={{
          [selected]: {
            selected: true,
            selectedColor: ACCENT,
            selectedTextColor: "#fff",
          },
        }}
        hideArrows
        theme={{
          backgroundColor: BG,
          calendarBackground: BG,
          textSectionTitleColor: "#fff",
          selectedDayBackgroundColor: ACCENT,
          selectedDayTextColor: "#fff",
          todayTextColor: ACCENT,
          dayTextColor: "#fff",
          textDisabledColor: "#555",
          monthTextColor: "#fff",
          arrowColor: ACCENT,
          textDayFontSize: 16,
          textMonthFontSize: 18,
        }}
      />

      {/* BOTÓN CREAR TAREA */}
      {!mostrarFormulario && (
        <TouchableOpacity
  style={[
    styles.newTaskButton,
    { bottom: 90 + insets.bottom },
    !selected && { opacity: 0.4 },
  ]}
  disabled={!selected}
  onPress={handleCreateTask}
>
          <Ionicons name="add-outline" size={20} color="#fff" />
          <Text style={styles.newTaskText}>Crear nueva tarea</Text>
        </TouchableOpacity>
      )}

      {/* ✅ FORMULARIO COMO OVERLAY CENTRADO */}
      {mostrarFormulario && (
        <View style={styles.createCardOverlay}>
          <View style={styles.createCard}>
            <View style={styles.createHeaderRow}>
              <Text style={styles.createTitle}>Nueva tarea</Text>
              <TouchableOpacity onPress={() => setMostrarFormulario(false)}>
                <Ionicons name="close-outline" size={20} color="#C9B6FF" />
              </TouchableOpacity>
            </View>

            {/* TÍTULO */}
            <Text style={styles.label}>Título</Text>
            <TextInput
              style={styles.input}
              placeholder="Escribe el título..."
              placeholderTextColor="#888"
              value={titulo}
              onChangeText={setTitulo}
            />

            {/* DESCRIPCIÓN */}
            <Text style={styles.label}>Descripción</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: "top" }]}
              placeholder="Escribe la descripción..."
              placeholderTextColor="#888"
              multiline
              value={descripcion}
              onChangeText={setDescripcion}
            />

            {/* CHIP FECHA (+ HORA CUANDO EXISTA) */}
            {!!dueAt && (
              <View style={{ marginTop: 10, marginBottom: 10 }}>
                <View style={styles.chip}>
                  <Ionicons name="time-outline" size={14} color="#C9B6FF" />
                  <Text style={styles.chipText}>{chipText}</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setHasTime(false);
                    }}
                  >
                    <Ionicons name="close" size={14} color="#C9B6FF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* BOTONES CATEGORÍA / HORA / GUARDAR */}
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.secondaryButtonText}>{selectedCategory}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={openTimeModal}
              >
                <Text style={styles.secondaryButtonText}>Hora</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.primaryButton} onPress={onSave}>
                <Text style={styles.primaryButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* NAV INFERIOR */}
      <View style={[styles.bottomNav, { paddingBottom: insets.bottom }]}>
        <TouchableOpacity onPress={() => router.push("/")}>
          <Ionicons name="checkmark-done-outline" size={20} color="#888" />
          <Text style={styles.navText}>Tareas</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItemActive}>
          <Ionicons name="calendar-outline" size={20} color="#fff" />
          <Text style={styles.navTextActive}>Calendario</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL CATEGORÍAS */}
      <Modal
        animationType="fade"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Establecer categoría</Text>

            <View style={styles.optionGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={styles.optionRow}
                  onPress={() => setSelectedCategory(cat)}
                >
                  <Ionicons
                    name={
                      selectedCategory === cat
                        ? "radio-button-on-outline"
                        : "radio-button-off-outline"
                    }
                    size={20}
                    color={selectedCategory === cat ? ACCENT : "#fff"}
                  />
                  <Text style={styles.optionText}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.doneText}>Hecho</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL HORA */}
      <Modal visible={timeModal} transparent animationType="fade">
        <View style={styles.dim}>
          <View style={styles.sheet}>
            <View style={styles.timeHeader}>
              <Text style={styles.timeBig}>
                {two(hour)}:{two(minute)}
              </Text>
              <View
                style={{ flexDirection: "row", gap: 6, alignItems: "center" }}
              >
                <TouchableOpacity
                  onPress={() => {}}
                  style={[styles.iconSwap, { borderColor: ACCENT }]}
                >
                  <Ionicons name="keypad-outline" size={18} color="#C8C8FF" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputWrap}>
              {/* Horas */}
              <View style={styles.stepCol}>
                <TouchableOpacity onPress={() => setHour((h) => (h % 12) + 1)}>
                  <Ionicons name="chevron-up" size={22} color="#C8C8FF" />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{two(hour)}</Text>
                <TouchableOpacity
                  onPress={() => setHour((h) => ((h + 10) % 12) + 1)}
                >
                  <Ionicons name="chevron-down" size={22} color="#C8C8FF" />
                </TouchableOpacity>
              </View>

              <Text style={styles.colon}>:</Text>

              {/* Minutos */}
              <View style={styles.stepCol}>
                <TouchableOpacity onPress={() => setMinute((m) => (m + 1) % 60)}>
                  <Ionicons name="chevron-up" size={22} color="#C8C8FF" />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{two(minute)}</Text>
                <TouchableOpacity
                  onPress={() => setMinute((m) => (m + 59) % 60)}
                >
                  <Ionicons name="chevron-down" size={22} color="#C8C8FF" />
                </TouchableOpacity>
              </View>

              {/* AM/PM */}
              <View style={[styles.stepCol, { marginLeft: 16 }]}>
                <TouchableOpacity onPress={() => setAmpm("AM")}>
                  <Ionicons name="chevron-up" size={22} color="#C8C8FF" />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{ampm}</Text>
                <TouchableOpacity onPress={() => setAmpm("PM")}>
                  <Ionicons name="chevron-down" size={22} color="#C8C8FF" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.bottomRow}>
              <TouchableOpacity onPress={onTimeCancel} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onTimeDone} style={styles.doneButton}>
                <Text style={styles.doneText}>Hecho</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ===== STYLES =====
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  header: {
    backgroundColor: CARD,
    borderBottomWidth: 1,
    borderBottomColor: ACCENT,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dropdownButton: {
    borderWidth: 1,
    borderColor: ACCENT,
    borderRadius: 8,
    padding: 5,
  },
  headerYear: {
    color: "#fff",
    fontSize: 14,
    textAlign: "center",
    fontWeight: "600",
  },
  headerMonth: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
  },
  headerArrows: {
    flexDirection: "row",
    gap: 15,
  },

  newTaskButton: {
  backgroundColor: ACCENT,
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  borderRadius: 14,
  paddingVertical: 13,
  marginHorizontal: 20,
  position: "absolute",
  left: 0,
  right: 0,
},

  newTaskText: { color: "#fff", fontWeight: "bold", marginLeft: 8 },

  // ✅ OVERLAY DEL FORMULARIO ENCIMA (CENTRADO)
  createCardOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  // ✅ FORMULARIO (ANCHITO COMO LA IMAGEN)
  createCard: {
    width: "90%",
    maxWidth: 380,
    alignSelf: "center",
    backgroundColor: CARD,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: ACCENT,
  },

  createHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  createTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },

  label: { color: "#C9B6FF", fontSize: 13, marginTop: 4, marginBottom: 4 },
  input: {
    borderRadius: 10,
    backgroundColor: SUB,
    color: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    marginBottom: 10,
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#241E4C",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: ACCENT,
    gap: 6,
    alignSelf: "flex-start",
  },
  chipText: { color: "#C9B6FF", fontSize: 12 },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  secondaryButton: {
    flex: 1,
    borderColor: ACCENT,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    marginHorizontal: 4,
    alignItems: "center",
  },
  secondaryButtonText: { color: "#fff", fontSize: 12 },
  primaryButton: {
    flex: 1,
    backgroundColor: ACCENT,
    borderRadius: 10,
    paddingVertical: 8,
    marginHorizontal: 4,
    alignItems: "center",
  },
  primaryButtonText: { color: "#fff", fontWeight: "bold", fontSize: 12 },

  bottomNav: {
  position: "absolute",
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: CARD,
  flexDirection: "row",
  justifyContent: "space-around",
  alignItems: "center",
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
  paddingTop: 12,
},
  navText: { color: "#888", fontSize: 12, marginTop: 4 },
  navItemActive: {
    alignItems: "center",
    borderColor: ACCENT,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  navTextActive: { color: "#fff", fontSize: 12, marginTop: 4 },

  // MODAL CATEGORÍAS
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    backgroundColor: CARD,
    borderRadius: 10,
    padding: 20,
    width: "85%",
    borderWidth: 1,
    borderColor: ACCENT,
  },
  modalTitle: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
    marginBottom: 16,
  },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "45%",
    marginVertical: 6,
  },
  optionText: { color: "#fff", fontSize: 14, marginLeft: 8 },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-evenly",
    marginTop: 4,
  },
  cancelButton: {
    backgroundColor: BG,
    borderColor: ACCENT,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 25,
  },
  cancelText: { color: "#fff", fontWeight: "500" },
  doneButton: {
    backgroundColor: ACCENT,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 25,
  },
  doneText: { color: "#fff", fontWeight: "600" },

  // MODALES BASE
  dim: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  sheet: {
    width: "88%",
    backgroundColor: CARD,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: ACCENT,
    padding: 16,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },

  // HORA
  timeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  timeBig: { color: "#fff", fontSize: 32, letterSpacing: 1 },
  iconSwap: {
    borderWidth: 1,
    borderColor: "transparent",
    padding: 6,
    borderRadius: 10,
    backgroundColor: BG,
  },
  inputWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 8,
    flexDirection: "row",
  },
  stepCol: { alignItems: "center", width: 64 },
  stepValue: { color: "#fff", fontSize: 28, fontWeight: "600" },
  colon: { color: "#fff", fontSize: 28, marginHorizontal: 6 },
});
