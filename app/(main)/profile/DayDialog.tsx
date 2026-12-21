"use client";

import { useRef, useState, type FormEvent } from "react";
import { Modal, ModalFooter } from "@/components/Modal";
import { Button, ErrorText, Field } from "@/components/ui";
import { WEEKDAYS, type DaySchedule, type Member, type SchoolLesson } from "@/lib/mock-data";
import { useStore } from "@/lib/store";

// «+ Хичээл нэмэх» дарахад нэмэгдэх хоосон мөр
const emptyLesson: SchoolLesson = { name: "", start: "", end: "", room: "", teacher: "" };

/** member өгвөл өөрийнхөө оронд тэр гишүүний хуваарийг оруулна (анх нэвтрээгүй гишүүн, Дүрэм 14). */
export default function DayDialog({ weekday, member, onClose }: { weekday: number; member?: Member; onClose: () => void }) {
  const { user, schedules, saveDay } = useStore();
  // Хэний хуваарийг засаж байгаа: өөрийн эсвэл анх нэвтрээгүй гишүүний
  const target = member ?? user;
  const day: DaySchedule | undefined = schedules[target.id]?.[weekday];
  const child = target.role === "child";
  // Маягтын утгууд: хадгалсан хуваариар эхэлнэ
  const [rest, setRest] = useState(day?.place === "off");
  const [start, setStart] = useState(day && day.place !== "off" ? day.start : "");
  const [end, setEnd] = useState(day && day.place !== "off" ? day.end : "");
  const [lessons, setLessons] = useState(() => (day?.place === "school" ? day.lessons : []).map((lesson, key) => ({ ...lesson, key })));
  // Хичээлийн мөр бүрийн давтагдашгүй дугаар (хасахад бусад мөр холилдохгүй)
  const nextKey = useRef(lessons.length);
  const [error, setError] = useState("");

  // Нэг хичээлийн нэг талбарыг өөрчилнө
  function updateLesson(key: number, field: keyof SchoolLesson, value: string) {
    setLessons((prev) => prev.map((row) => row.key === key ? { ...row, [field]: value } : row));
  }

  // «Хадгалах» дарахад: цагийн дараалал, тарах цаг, хичээлийг шалгаад (Дүрэм 11, 12) хадгална
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rest) {
      saveDay(weekday, { place: "off" }, target.id);
    } else {
      if (start && end && end <= start) return setError("Тарах цаг эхлэх цагаас хойш байна.");
      if (!child && !end) return setError("Ажил тарах цагаа оруулна уу.");
      if (child && lessons.some((row) => !row.name.trim() || !row.start || row.end <= row.start)) {
        return setError("Хичээл бүрийн нэр, эхлэх ба дуусах цагийг шалгана уу.");
      }
      if (child) {
        const saved = lessons.map(({ name, start, end, room, teacher }) => ({
          name: name.trim(), start, end, room: room.trim(), teacher: teacher.trim(),
        })).sort((a, b) => a.start.localeCompare(b.start));
        saveDay(weekday, { place: "school", start, end, lessons: saved }, target.id);
      } else {
        saveDay(weekday, { place: "work", start, end }, target.id);
      }
    }
    onClose();
  }

  return (
    <Modal title={`${WEEKDAYS[weekday - 1]} гарагийн хуваарь`} sub={member?.name} onClose={onClose} size={child ? "lg" : "md"}>
      <form onSubmit={submit}>
        <div className="grid gap-4">
          <label className="flex items-center gap-2"><input type="checkbox" checked={rest} onChange={(e) => setRest(e.target.checked)} />Амралтын өдөр</label>
          {!rest && <>
            <div className="grid grid-cols-2 gap-3">
              <Field id="day-start" type="time" label="Эхлэх цаг" value={start} onChange={(e) => setStart(e.target.value)} />
              <Field id="day-end" type="time" label="Тарах цаг" required={!child} value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
            {child && <>
              <p className="text-sm text-muted">Тарах цагийг хоосон үлдээвэл сүүлийн хичээлийн дуусах цагаар харуулна.</p>
              {lessons.map((lesson, i) => (
                <fieldset key={lesson.key} className="grid gap-3 rounded-md border border-line p-3">
                  <legend className="px-1 font-semibold">{i + 1}-р хичээл</legend>
                  <Field id={`name-${lesson.key}`} label="Хичээлийн нэр" required value={lesson.name} onChange={(e) => updateLesson(lesson.key, "name", e.target.value)} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field id={`start-${lesson.key}`} type="time" label="Эхлэх цаг" required value={lesson.start} onChange={(e) => updateLesson(lesson.key, "start", e.target.value)} />
                    <Field id={`end-${lesson.key}`} type="time" label="Дуусах цаг" required value={lesson.end} onChange={(e) => updateLesson(lesson.key, "end", e.target.value)} />
                    <Field id={`room-${lesson.key}`} label="Өрөө" value={lesson.room} onChange={(e) => updateLesson(lesson.key, "room", e.target.value)} />
                    <Field id={`teacher-${lesson.key}`} label="Багш" value={lesson.teacher} onChange={(e) => updateLesson(lesson.key, "teacher", e.target.value)} />
                  </div>
                  <button type="button" className="justify-self-end text-sm text-danger" onClick={() => setLessons(lessons.filter((row) => row.key !== lesson.key))}>Хичээл хасах</button>
                </fieldset>
              ))}
              <Button type="button" variant="secondary" onClick={() => setLessons([...lessons, { ...emptyLesson, key: nextKey.current++ }])}>+ Хичээл нэмэх</Button>
            </>}
          </>}
          <ErrorText>{error}</ErrorText>
        </div>
        <ModalFooter onCancel={onClose} />
      </form>
    </Modal>
  );
}
