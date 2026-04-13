import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  PanResponder, // ✅ swipe
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Calendar } from "react-native-calendars";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";


// 👇 OJO con la ruta: desde (tabs)/ subes uno y llegas a app/tasksDb.js
import { loadTasks, saveTasks } from "../tasksDb";

const ACCENT = "#7A2FFF";
const BG = "#0E0D2B";
const CARD = "#1A1A3C";
const SUB = "#141332";

function two(n: number) {
  return n.toString().padStart(2, "0");
}
function formatNice(d?: Date) {
  if (!d) return "";
  const day = d.toLocaleDateString("es-ES", {
    weekday: "short",
    day: "2-digit",
    month: "long",
  });
  const h = d.getHours();
  const m = d.getMinutes();
  const h12 = ((h + 11) % 12) + 1;
  const ampm = h >= 12 ? "PM" : "AM";
  return `${day} • ${two(h12)}:${two(m)} ${ampm}`;
}

type Task = {
  id: string;
  title: string;
  description?: string;
  category: string;
  subtasks: string[];
  dueAt: string | null;
};

const CATEGORIES = ["Sin Categoria", "Personal", "Trabajo", "Diario"];

export default function TasksScreen() {
  const insets = useSafeAreaInsets();

  const router = useRouter();

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [subtarea, setSubtarea] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);

  // ✅ MENU (EDITAR/ELIMINAR) POR TAREA
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Subtareas (las dejamos en lógica pero ya no se muestran)
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const addSubtask = () => {
    const t = subtarea.trim();
    if (!t) return;
    setSubtasks((prev) => [...prev, t]);
    setSubtarea("");
  };
  const removeSubtask = (idx: number) =>
    setSubtasks((prev) => prev.filter((_, i) => i !== idx));

  // Categorías
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("Sin Categoria");

  // Fecha y hora
  const [dateModal, setDateModal] = useState(false);
  const [timeModal, setTimeModal] = useState(false);
  const [selected, setSelected] = useState<string | null>(null); // "YYYY-MM-DD"
  const [dueAt, setDueAt] = useState<Date | undefined>(undefined);
  const [hour, setHour] = useState<number>(1);
  const [minute, setMinute] = useState<number>(0);
  const [ampm, setAmpm] = useState<"AM" | "PM">("AM");

  // ✅ SWIPE PARA CAMBIAR HORA (sin cambiar diseño)
  const stepDy = React.useRef({ h: 0, m: 0, a: 0 });

  const makeStepperPan = (key: "h" | "m" | "a", onStep: (dir: 1 | -1) => void) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        stepDy.current[key] += g.dy;
        const TH = 18; // sensibilidad

        while (stepDy.current[key] <= -TH) {
          stepDy.current[key] += TH;
          onStep(+1); // swipe arriba
        }
        while (stepDy.current[key] >= TH) {
          stepDy.current[key] -= TH;
          onStep(-1); // swipe abajo
        }
      },
      onPanResponderRelease: () => {
        stepDy.current[key] = 0;
      },
      onPanResponderTerminate: () => {
        stepDy.current[key] = 0;
      },
    });

  const panHour = useMemo(
    () =>
      makeStepperPan("h", (dir) => {
        setHour((h) => {
          if (dir === +1) return (h % 12) + 1;
          return ((h + 10) % 12) + 1;
        });
      }),
    []
  );

  const panMinute = useMemo(
    () =>
      makeStepperPan("m", (dir) => {
        setMinute((m) => (m + (dir === +1 ? 1 : 59)) % 60);
      }),
    []
  );

  const panAmpm = useMemo(
    () =>
      makeStepperPan("a", (_dir) => {
        setAmpm((v) => (v === "AM" ? "PM" : "AM"));
      }),
    []
  );

  const todayLabel = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    day: "2-digit",
    month: "short",
  });

  // cargar/guardar tareas
  useEffect(() => {
    loadTasks()
      .then((loaded) => {
        setTasks((loaded || []) as Task[]);
      })
      .catch((e) => console.log("Error loadTasks:", e));
  }, []);

  useEffect(() => {
    saveTasks(tasks).catch((e: unknown) => console.log("Error saveTasks:", e));
  }, [tasks]);

  const openDateFirst = () => setDateModal(true);

  const onDateDone = () => {
    if (!selected) return setDateModal(false);
    let base = dueAt ?? new Date();
    const [y, m, d] = selected.split("-").map((x) => parseInt(x, 10));
    const h = dueAt ? dueAt.getHours() : 1;
    const mm = dueAt ? dueAt.getMinutes() : 0;
    const h12 = ((h + 11) % 12) + 1;
    setHour(h12);
    setMinute(mm);
    setAmpm(h >= 12 ? "PM" : "AM");
    base = new Date(y, m - 1, d, h, mm, 0, 0);
    setDueAt(base);

    setDateModal(false);
    setTimeModal(true);
  };

  const onTimeCancel = () => setTimeModal(false);

  const onTimeDone = () => {
    if (!selected && !dueAt) return setTimeModal(false);
    const base = dueAt ?? new Date();
    const [y, m, d] = (
      selected ??
      `${base.getFullYear()}-${two(base.getMonth() + 1)}-${two(base.getDate())}`
    )
      .split("-")
      .map((x) => parseInt(x, 10));
    const h24 = ampm === "PM" ? (hour % 12) + 12 : hour % 12;
    const finalDate = new Date(y, m - 1, d, h24, minute, 0, 0);
    setDueAt(finalDate);
    setTimeModal(false);
  };

  useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const num = i + 1;
        const angle = (Math.PI / 6) * (num - 3);
        const r = 92;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        return { num, x, y };
      }),
    []
  );

  const onSave = async () => {
    const titleTrimmed = titulo.trim();
    if (!titleTrimmed) return;

    const task: Task = {
      id: Date.now().toString(),
      title: titleTrimmed,
      description: descripcion.trim(),
      category: selectedCategory,
      subtasks, // sigue existiendo pero sin UI
      dueAt: dueAt ? dueAt.toISOString() : null,
    };

    setTasks((prev) => [...prev, task]);

    setTitulo("");
    setDescripcion("");
    setSubtarea("");
    setSubtasks([]);
    setSelected(null);
    setDueAt(undefined);
    setMostrarFormulario(false);
  };

  const getFormattedDue = (iso: string | null) =>
    iso ? formatNice(new Date(iso)) : "";

  // ✅ ELIMINAR / EDITAR
  const deleteTask = async (id: string) => {
    const target = tasks.find((t) => t.id === id);
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setOpenMenuId(null);
  };

  const editTask = async (task: Task) => {

    setTitulo(task.title);
    setDescripcion(task.description ?? "");
    setSelectedCategory(task.category);
    setDueAt(task.dueAt ? new Date(task.dueAt) : undefined);

    // quitamos la tarea vieja (porque la vas a guardar de nuevo)
    setTasks((prev) => prev.filter((t) => t.id !== task.id));

    setMostrarFormulario(true);
    setOpenMenuId(null);
  };

  // Contadores por categoría
  const categoriesWithCount = useMemo(
    () =>
      CATEGORIES.map((c) => ({
        name: c,
        count: tasks.filter((t) => t.category === c).length,
      })),
    [tasks]
  );

  // Tareas filtradas por categoría
  const filteredTasks = useMemo(
    () => tasks.filter((t) => t.category === selectedCategory),
    [tasks, selectedCategory]
  );

  return (
  <SafeAreaView style={styles.container} edges={["top"]}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerHello}>Hola 👋</Text>
          <Text style={styles.headerTitle}>Tus tareas</Text>
        </View>
        <View style={styles.headerDatePill}>
          <Ionicons name="calendar-outline" size={16} color="#C9B6FF" />
          <Text style={styles.headerDateText}>{todayLabel}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* RESUMEN */}
        <View style={styles.summaryCard}>
          <View>
            <Text style={styles.summaryTitle}>Tareas de hoy</Text>
            <Text style={styles.summarySubtitle}>{tasks.length} en total</Text>
          </View>
          <View style={styles.summaryBubble}>
            <Ionicons name="checkmark-done-outline" size={18} color="#fff" />
            <Text style={styles.summaryBubbleText}>Organiza tu día</Text>
          </View>
        </View>

        {/* CATEGORÍAS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categorías</Text>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Text style={styles.sectionAction}>Cambiar</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {categoriesWithCount.map((cat) => {
            const isActive = cat.name === selectedCategory;
            return (
              <TouchableOpacity
                key={cat.name}
                style={[
                  styles.categoryCard,
                  isActive && styles.categoryCardActive,
                ]}
                onPress={() => setSelectedCategory(cat.name)}
              >
                <View style={styles.categoryRow}>
                  <Ionicons
                    name="folder-outline"
                    size={18}
                    color={isActive ? "#fff" : "#C9B6FF"}
                  />
                  <Text
                    style={[
                      styles.categoryName,
                      isActive && styles.categoryNameActive,
                    ]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.categoryCount,
                    isActive && styles.categoryCountActive,
                  ]}
                >
                  {cat.count} tareas
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* LISTA DE TAREAS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tareas programadas</Text>
        </View>

        {filteredTasks.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="moon-outline" size={22} color="#6E6AA8" />
            <Text style={styles.emptyTitle}>Nada por aquí aún</Text>
            <Text style={styles.emptySubtitle}>
              No hay tareas en esta categoría. Crea una con el botón de abajo.
            </Text>
          </View>
        ) : (
          <View style={{ marginTop: 6 }}>
            {filteredTasks.map((t) => (
              <View key={t.id} style={styles.taskRow}>
                <View style={styles.taskColorBar} />
                <View style={{ flex: 1 }}>
                  <View style={styles.taskTopRow}>
                    <Text style={styles.taskTitle} numberOfLines={1}>
                      {t.title}
                    </Text>

                    <View style={styles.taskRightRow}>
                      <View style={styles.taskCategoryPill}>
                        <Text style={styles.taskCategoryText} numberOfLines={1}>
                          {t.category}
                        </Text>
                      </View>

                      <View style={styles.menuWrap}>
                        <TouchableOpacity
                          style={styles.taskDropBtn}
                          onPress={() =>
                            setOpenMenuId((curr) =>
                              curr === t.id ? null : t.id
                            )
                          }
                          activeOpacity={0.85}
                        >
                          <Ionicons
                            name={
                              openMenuId === t.id
                                ? "chevron-up-outline"
                                : "chevron-down-outline"
                            }
                            size={16}
                            color="#C9B6FF"
                          />
                        </TouchableOpacity>

                        {openMenuId === t.id && (
                          <View style={styles.dropMenu}>
                            <TouchableOpacity
                              style={styles.dropItem}
                              onPress={() => editTask(t)}
                              activeOpacity={0.85}
                            >
                              <Ionicons
                                name="create-outline"
                                size={16}
                                color="#C9B6FF"
                              />
                              <Text style={styles.dropItemText}>Editar</Text>
                            </TouchableOpacity>

                            <View style={styles.dropDivider} />

                            <TouchableOpacity
                              style={styles.dropItem}
                              onPress={() => deleteTask(t.id)}
                              activeOpacity={0.85}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={16}
                                color="#FF6B6B"
                              />
                              <Text
                                style={[
                                  styles.dropItemText,
                                  { color: "#FF6B6B" },
                                ]}
                              >
                                Eliminar
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>

                  {!!t.description && (
                    <Text style={styles.taskDescriptionText} numberOfLines={2}>
                      {t.description}
                    </Text>
                  )}

                  {!!t.dueAt && (
                    <View style={styles.taskTimeRow}>
                      <Ionicons
                        name="time-outline"
                        size={14}
                        color="#C9B6FF"
                      />
                      <Text style={styles.taskTimeText}>
                        {getFormattedDue(t.dueAt)}
                      </Text>
                    </View>
                  )}

                  {t.subtasks.length > 0 && (
                    <Text style={styles.taskSubtasksText}>
                      {t.subtasks.length} subtarea(s)
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* FORMULARIO flotante + fondo transparente detrás */}
      {mostrarFormulario && (
        <View style={styles.createCardOverlay}>
          <View style={styles.createCard}>
            <View style={styles.createHeaderRow}>
              <Text style={styles.createTitle}>Nueva tarea</Text>
              <TouchableOpacity onPress={() => setMostrarFormulario(false)}>
                <Ionicons name="close-outline" size={20} color="#C9B6FF" />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Título</Text>
            <TextInput
              style={styles.input}
              placeholder="Escribe el título..."
              placeholderTextColor="#888"
              value={titulo}
              onChangeText={setTitulo}
            />

            <Text style={styles.label}>Descripción</Text>
            <TextInput
              style={[styles.input, { height: 90, textAlignVertical: "top" }]}
              placeholder="Escribe la descripción..."
              placeholderTextColor="#888"
              multiline
              value={descripcion}
              onChangeText={setDescripcion}
            />

            {!!dueAt && (
              <View style={{ marginBottom: 10 }}>
                <View style={styles.chip}>
                  <Ionicons name="time-outline" size={14} color="#C9B6FF" />
                  <Text style={styles.chipText}>{formatNice(dueAt)}</Text>
                  <TouchableOpacity onPress={() => setDueAt(undefined)}>
                    <Ionicons name="close" size={14} color="#C9B6FF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.secondaryButtonText}>
                  {selectedCategory}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={openDateFirst}
              >
                <Text style={styles.secondaryButtonText}>Fecha y hora</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.primaryButton} onPress={onSave}>
                <Text style={styles.primaryButtonText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* FAB */}
      {!mostrarFormulario && (
        <TouchableOpacity
  style={[
    styles.newTaskButton,
    { marginBottom: insets.bottom },
  ]}
  onPress={() => setMostrarFormulario(true)}
>

          <Ionicons name="add-outline" size={20} color="#fff" />
          <Text style={styles.newTaskText}>Crear nueva tarea</Text>
        </TouchableOpacity>
      )}

      {/* Bottom nav */}
     <View
       style={[
        styles.bottomNav,
         { paddingBottom: insets.bottom > 0 ? insets.bottom : 12 },
       ]}
    >
      <TouchableOpacity style={styles.navItemActive}>

          <Ionicons name="checkmark-done-outline" size={20} color="#fff" />
          <Text style={styles.navTextActive}>Tareas</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => router.push("/explore")}
        >
          <Ionicons name="calendar-outline" size={20} color="#888" />
          <Text style={styles.navText}>Calendario</Text>
        </TouchableOpacity>
      </View>

      {/* MODALES (categorías, fecha, hora, reminder) */}
      {/* Categorías */}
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

      {/* Fecha */}
      <Modal visible={dateModal} transparent animationType="fade">
        <View style={styles.dim}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Selecciona fecha</Text>
            </View>

            <Calendar
              theme={{
                backgroundColor: CARD,
                calendarBackground: CARD,
                dayTextColor: "#C8C8FF",
                monthTextColor: "#fff",
                textDisabledColor: "#4C4B6B",
                arrowColor: "#C8C8FF",
                selectedDayBackgroundColor: ACCENT,
                selectedDayTextColor: "#fff",
                todayTextColor: "#fff",
                textSectionTitleColor: "#9B97C8",
              }}
              onDayPress={(d) => setSelected(d.dateString)}
              markedDates={selected ? { [selected]: { selected: true } } : undefined}
              style={{ borderRadius: 10 }}
            />

            <View style={styles.bottomRow}>
              <TouchableOpacity
                onPress={() => setDateModal(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onDateDone} style={styles.doneButton}>
                <Text style={styles.doneText}>Hecho</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Hora */}
      <Modal visible={timeModal} transparent animationType="fade">
        <View style={styles.dim}>
          <View style={styles.sheet}>
            <View style={styles.timeHeader}>
              <Text style={styles.timeBig}>
                {two(hour)}:{two(minute)}
              </Text>
              <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                <TouchableOpacity onPress={() => {}} style={[styles.iconSwap, { borderColor: ACCENT }]}>
                  <Ionicons name="keypad-outline" size={18} color="#C8C8FF" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputWrap}>
              <View style={styles.stepCol} {...panHour.panHandlers}>
                <TouchableOpacity onPress={() => setHour((h) => (h % 12) + 1)}>
                  <Ionicons name="chevron-up" size={22} color="#C8C8FF" />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{two(hour)}</Text>
                <TouchableOpacity onPress={() => setHour((h) => ((h + 10) % 12) + 1)}>
                  <Ionicons name="chevron-down" size={22} color="#C8C8FF" />
                </TouchableOpacity>
              </View>

              <Text style={styles.colon}>:</Text>

              <View style={styles.stepCol} {...panMinute.panHandlers}>
                <TouchableOpacity onPress={() => setMinute((m) => (m + 1) % 60)}>
                  <Ionicons name="chevron-up" size={22} color="#C8C8FF" />
                </TouchableOpacity>
                <Text style={styles.stepValue}>{two(minute)}</Text>
                <TouchableOpacity onPress={() => setMinute((m) => (m + 59) % 60)}>
                  <Ionicons name="chevron-down" size={22} color="#C8C8FF" />
                </TouchableOpacity>
              </View>

              <View style={[styles.stepCol, { marginLeft: 16 }]} {...panAmpm.panHandlers}>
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  scroll: {
  paddingHorizontal: 20,
  paddingBottom: 240,
},
  header: {
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerHello: { color: "#C9B6FF", fontSize: 13 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 2 },
  headerDatePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: CARD,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "#2C2850",
  },
  headerDateText: { color: "#C9B6FF", fontSize: 12, marginLeft: 6 },

  summaryCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryTitle: { color: "#fff", fontSize: 16, fontWeight: "600" },
  summarySubtitle: { color: "#9B97C8", fontSize: 12, marginTop: 4 },
  summaryBubble: {
    backgroundColor: ACCENT,
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryBubbleText: { color: "#fff", fontSize: 11 },

  sectionHeader: {
    marginTop: 4,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  sectionAction: { color: "#C9B6FF", fontSize: 12 },

  categoriesScroll: { paddingVertical: 4, paddingBottom: 4 },
  categoryCard: {
    width: 130,
    backgroundColor: CARD,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
    marginRight: 10,
    borderWidth: 1,
    borderColor: "#26244A",
  },
  categoryCardActive: {
    borderColor: ACCENT,
    backgroundColor: "#201C4A",
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  categoryName: {
    color: "#C9B6FF",
    fontSize: 13,
    marginLeft: 6,
  },
  categoryNameActive: { color: "#fff", fontWeight: "600" },
  categoryCount: { color: "#7D79AD", fontSize: 11 },
  categoryCountActive: { color: "#D8D3FF" },

  emptyBox: {
    marginTop: 8,
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  emptyTitle: { color: "#fff", fontSize: 14, marginTop: 6 },
  emptySubtitle: {
    color: "#9B97C8",
    fontSize: 12,
    marginTop: 3,
    textAlign: "center",
  },

  taskRow: {
  flexDirection: "row",
  backgroundColor: CARD,
  borderRadius: 14,
  paddingVertical: 10,
  paddingHorizontal: 12,
  marginBottom: 8,
  overflow: "visible",   // 🔥 IMPORTANTE
  zIndex: 1,
},
  taskColorBar: {
    width: 3,
    borderRadius: 3,
    backgroundColor: ACCENT,
    marginRight: 10,
  },
  taskTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  taskTitle: { color: "#fff", fontSize: 14, fontWeight: "500", flex: 1 },
  taskCategoryPill: {
    marginLeft: 8,
    marginRight: 25,
    backgroundColor: "#241E4C",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    transform: [{ translateY: 9 }],
  },
  taskCategoryText: { color: "#C9B6FF", fontSize: 10 },
  taskTimeRow: { flexDirection: "row", alignItems: "center", marginTop: 4, gap: 4 },
  taskTimeText: { color: "#C9B6FF", fontSize: 11 },
  taskDescriptionText: { color: "#D0CCFF", fontSize: 11, marginTop: 4 },
  taskSubtasksText: { color: "#7D79AD", fontSize: 11, marginTop: 4 },

  createCardOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 0,
  },
  createCard: {
    width: "100%",
    maxWidth: 420,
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

  buttonRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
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

  newTaskButton: {
    backgroundColor: ACCENT,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
    paddingVertical: 13,
    marginHorizontal: 20,
    position: "absolute",
    bottom: 90,
    left: 0,
    right: 0,
  },
  newTaskText: { color: "#fff", fontWeight: "bold", marginLeft: 8 },

  bottomNav: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: CARD,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingVertical: 10,
  },
  navItem: { alignItems: "center" },
  navItemActive: {
    alignItems: "center",
    borderColor: ACCENT,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  navText: { color: "#888", fontSize: 12, marginTop: 4 },
  navTextActive: { color: "#fff", fontSize: 12, marginTop: 4 },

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
  modalTitle: { color: "#fff", fontWeight: "600", fontSize: 16, marginBottom: 16 },
  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  optionRow: { flexDirection: "row", alignItems: "center", width: "45%", marginVertical: 6 },
  optionText: { color: "#fff", fontSize: 14, marginLeft: 8 },
  modalButtons: { flexDirection: "row", justifyContent: "space-evenly", marginTop: 4 },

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
  sheetHeader: { paddingBottom: 8 },
  sheetTitle: { color: "#C8C8FF", fontSize: 14, marginBottom: 8 },
  bottomRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  timeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  timeBig: { color: "#fff", fontSize: 32, letterSpacing: 1 },
  iconSwap: { borderWidth: 1, borderColor: "transparent", padding: 6, borderRadius: 10, backgroundColor: BG },
  inputWrap: { alignItems: "center", justifyContent: "center", paddingVertical: 12, gap: 8, flexDirection: "row" },
  stepCol: { alignItems: "center", width: 64 },
  stepValue: { color: "#fff", fontSize: 28, fontWeight: "600" },
  colon: { color: "#fff", fontSize: 28, marginHorizontal: 6 },

  taskRightRow: { flexDirection: "row", alignItems: "center", marginLeft: 8 },
  taskDropBtn: {
    marginLeft: 8,
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: ACCENT,
    backgroundColor: BG,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ translateY: 9 }, { translateX: -10 }],
  },

  menuWrap: {
  position: "relative",
  overflow: "visible", // 🔥 CLAVE
  zIndex: 10,
},
  dropMenu: {
  position: "absolute",
  bottom: 36,        // 👈 abre hacia arriba
  right: 0,
  width: 150,
  backgroundColor: CARD,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: "#2C2850",
  paddingVertical: 6,
  zIndex: 99999,
  elevation: 20,
},
  dropItem: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, paddingHorizontal: 10 },
  dropItemText: { color: "#fff", fontSize: 13 },
  dropDivider: { height: 1, backgroundColor: "#2C2850", marginHorizontal: 8 },

});
