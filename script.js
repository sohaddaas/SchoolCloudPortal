
// ==========================================
// 1. الاتصال بقاعدة البيانات السحابية
// ==========================================

const SUPABASE_URL =
    "https://ebkkypgquqfwqqskoerr.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_stAyIG90tIUO_cWeOKYHIw_oesXYO0h";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const get = id => document.getElementById(id);

let lessonRequest = 0;
let resourceRequest = 0;

// ==========================================
// 2. تشغيل الموقع
// ==========================================

document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {

    get("grade").addEventListener("change", loadUnits);
    get("subject").addEventListener("change", loadUnits);

    try {

        await Promise.all([
            loadStatistics(),
            loadUnits()
        ]);

        get("connection-status").textContent =
            "● تم الاتصال بالخادم السحابي بنجاح";

    } catch (error) {

        console.error(error);

        get("connection-status").textContent =
            "تعذر الاتصال بالخادم أو استرجاع البيانات";

    }
}

// ==========================================
// 3. استرجاع الإحصائيات
// ==========================================

async function loadStatistics() {

    const tables = [
        ["units", "units-count"],
        ["lessons", "lessons-count"],
        ["learning_resources", "resources-count"]
    ];

    await Promise.all(tables.map(async ([table, id]) => {

        const { count, error } = await db
            .from(table)
            .select("*", {
                count: "exact",
                head: true
            });

        if (error) throw error;

        get(id).textContent = count ?? 0;

    }));
}

// ==========================================
// 4. استرجاع الوحدات الدراسية
// ==========================================

async function loadUnits() {

    lessonRequest++;
    resourceRequest++;

    const container = get("units-container");

    get("lessons-section").hidden = true;
    get("resources-section").hidden = true;

    showMessage(container, "جارٍ تحميل الوحدات...");

    const grade = Number(get("grade").value);
    const subject = get("subject").value;

    const { data, error } = await db
        .from("units")
        .select("*")
        .eq("grade", grade)
        .eq("subject", subject)
        .eq("curriculum_year", 2026)
        .order("unit_number");

    if (error) {

        showMessage(
            container,
            "تعذر تحميل الوحدات الدراسية",
            true
        );

        throw error;
    }

    container.replaceChildren();

    if (!data.length) {

        showMessage(container, "لا توجد وحدات دراسية");
        return;
    }

    data.forEach(unit => {

        const card = document.createElement("div");

        card.className = "unit-card";

        const number = document.createElement("p");
        number.textContent = `الوحدة ${unit.unit_number}`;

        const title = document.createElement("h3");
        title.textContent = unit.unit_name;

        const description = document.createElement("p");
        description.textContent = "اضغط لعرض الدروس ←";

        card.append(number, title, description);

        makeClickable(card, () => loadLessons(unit));

        container.appendChild(card);

    });
}

// ==========================================
// 5. استرجاع دروس الوحدة المختارة
// ==========================================

async function loadLessons(unit) {

    const request = ++lessonRequest;
    resourceRequest++;

    const section = get("lessons-section");
    const container = get("lessons-container");

    section.hidden = false;

    get("resources-section").hidden = true;

    get("selected-unit-title").textContent =
        unit.unit_name;

    showMessage(container, "جارٍ تحميل الدروس...");

    const { data, error } = await db
        .from("lessons")
        .select("*")
        .eq("unit_id", unit.id)
        .order("lesson_number");

    if (request !== lessonRequest) return;

    if (error) {

        console.error(error);

        showMessage(
            container,
            "تعذر تحميل الدروس",
            true
        );

        return;
    }

    container.replaceChildren();

    if (!data.length) {

        showMessage(container, "لا توجد دروس حاليًا");
        return;
    }

    data.forEach(lesson => {

        const card = document.createElement("div");
        card.className = "lesson-card";

        const title = document.createElement("h3");

        title.textContent =
            `الدرس ${lesson.lesson_number}: ${lesson.lesson_name}`;

        card.appendChild(title);

        makeClickable(card, () => loadResources(lesson));

        container.appendChild(card);

    });

    section.scrollIntoView({ behavior: "smooth" });
}

// ==========================================
// 6. استرجاع المصادر التعليمية
// ==========================================

async function loadResources(lesson) {

    const request = ++resourceRequest;

    const section = get("resources-section");
    const container = get("resources-container");

    section.hidden = false;

    get("selected-lesson-title").textContent =
        lesson.lesson_name;

    showMessage(container, "جارٍ تحميل المصادر التعليمية...");

    const { data, error } = await db
        .from("learning_resources")
        .select("*")
        .eq("lesson_id", lesson.id)
        .order("id");

    if (request !== resourceRequest) return;

    if (error) {

        console.error(error);

        showMessage(
            container,
            "تعذر تحميل المصادر التعليمية",
            true
        );

        return;
    }

    container.replaceChildren();

    if (!data.length) {

        showMessage(
            container,
            "لم تتم إضافة مصادر تعليمية لهذا الدرس بعد."
        );

        section.scrollIntoView({ behavior: "smooth" });
        return;
    }

    data.forEach(resource => {

        const card = document.createElement("div");
        card.className = "resource-card";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = resource.title;

        const type = document.createElement("p");
        type.textContent =
            "نوع الملف: " + translateType(resource.resource_type);

        details.append(title, type);

        card.appendChild(details);

        const url = safeUrl(resource.file_url);

        if (url) {

            const link = document.createElement("a");

            link.className = "download-button";
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "فتح / تحميل الملف ⬇";

            card.appendChild(link);

        }

        container.appendChild(card);

    });

    section.scrollIntoView({ behavior: "smooth" });
}

// ==========================================
// 7. ترجمة أنواع الملفات
// ==========================================

function translateType(type) {

    const types = {
        PowerPoint: "عرض تقديمي",
        PDF: "مستند إلكتروني",
        Word: "مستند نصي",
        Video: "فيديو تعليمي",
        Image: "صورة تعليمية",
        Audio: "ملف صوتي"
    };

    return types[type] || type || "مصدر تعليمي";
}

// ==========================================
// 8. الدوال المساعدة والحماية
// ==========================================

function showMessage(container, message, isError = false) {

    const p = document.createElement("p");

    p.className = isError
        ? "error-message"
        : "empty-message";

    p.textContent = message;

    container.replaceChildren(p);
}

function makeClickable(element, action) {

    element.tabIndex = 0;
    element.setAttribute("role", "button");

    element.addEventListener("click", action);

    element.addEventListener("keydown", event => {

        if (event.key === "Enter" || event.key === " ") {

            event.preventDefault();
            action();

        }
    });
}

function safeUrl(value) {

    try {

        const url = new URL(value);

        return url.protocol === "https:"
            ? url.href
            : null;

    } catch {

        return null;
    }
}
