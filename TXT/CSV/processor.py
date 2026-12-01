import json
import sys
from pathlib import Path


def cargar_estado(ruta_txt: str) -> dict:
    contenido = Path(ruta_txt).read_text(encoding="utf-8")
    return json.loads(contenido)


def generar_resumen(data: dict) -> str:
    usuarios = {u["id"]: u["name"] for u in data.get("users", [])}
    asignaturas = {s["id"]: s["title"] for s in data.get("subjects", [])}
    actividades = {a["id"]: a for a in data.get("activities", [])}
    entregas = data.get("submissions", [])
    asistencias = data.get("attendance", [])

    lineas = [
        "RESUMEN PROCESADO EN PYTHON - LMS AULA DIGITAL",
        "=" * 48,
        f"Usuarios registrados: {len(usuarios)}",
        f"Asignaturas activas: {len(asignaturas)}",
        f"Talleres creados: {len(actividades)}",
        "",
        "CALIFICACIONES:",
        "-" * 48,
    ]

    notas = [e["score"] for e in entregas if e.get("score") is not None]
    promedio = round(sum(notas) / len(notas), 2) if notas else 0.0

    for e in entregas:
        est = usuarios.get(e.get("studentId"), "Estudiante")
        act = actividades.get(e.get("activityId"), {})
        subj = asignaturas.get(act.get("subjectId"), "Asignatura")
        nota = e.get("score") if e.get("score") is not None else "Pendiente"
        lineas.append(f"- {est} | {subj} | {act.get('title', 'Taller')} | Nota: {nota}")

    lineas.append(f"\nPromedio general de notas calificadas: {promedio}")
    lineas.extend(["", "ASISTENCIA:", "-" * 48])

    for reg in asistencias:
        subj = asignaturas.get(reg.get("subjectId"), reg.get("subjectId"))
        fecha = reg.get("date", "Sin fecha")
        lineas.append(f"[{fecha}] {subj}")
        for st_id, estado in reg.get("records", {}).items():
            lineas.append(f"   * {usuarios.get(st_id, st_id)}: {estado}")

    return "\n".join(lineas)


def main():
    archivo_entrada = sys.argv[1] if len(sys.argv) > 1 else "LMS_Estado.txt"
    archivo_salida = sys.argv[2] if len(sys.argv) > 2 else "Resumen_Python.txt"

    if not Path(archivo_entrada).exists():
        print(f"No se encontró '{archivo_entrada}'. Exporta el estado desde el LMS primero.")
        return

    datos = cargar_estado(archivo_entrada)
    resumen = generar_resumen(datos)
    Path(archivo_salida).write_text(resumen, encoding="utf-8")
    print(f"Resumen generado en '{archivo_salida}'.")


if __name__ == "__main__":
    main()
