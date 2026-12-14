
const STORAGE_KEY = "studentAttendanceSystem_v1";

let students = [];

try {
    students = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
} catch {
    students = [];
}

const studentForm = document.getElementById("studentForm");
const studentTable = document.getElementById("studentTable");
const attendanceDate = document.getElementById("attendanceDate");
const searchInput = document.getElementById("searchInput");
const formMessage = document.getElementById("formMessage");

// Get today's date in local time
function getTodayDate() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Save student information
function saveStudents() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(students)
    );
}

// Prevent HTML injection when displaying user-entered values
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Get attendance status
function getStatus(student, date) {
    return student.attendance?.[date] || "";
}

// Add a new student
studentForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("studentName").value.trim();
    const id = document.getElementById("studentId").value.trim();
    const course = document.getElementById("studentCourse").value.trim();

    if (!name || !id) {
        return;
    }

    const exists = students.some(
        student => student.id.toLowerCase() === id.toLowerCase()
    );

    if (exists) {
        formMessage.textContent =
            "Student ID already exists. Please enter a unique ID.";
        formMessage.style.color = "#b42318";
        return;
    }

    students.push({
        name: name,
        id: id,
        course: course,
        attendance: {}
    });

    saveStudents();

    studentForm.reset();

    formMessage.textContent = "Student added successfully!";
    formMessage.style.color = "#167447";

    displayStudents();
});

// Display student records
function displayStudents() {

    const search = searchInput.value.toLowerCase().trim();

    const filteredStudents = students.filter(student => {
        return (
            student.name.toLowerCase().includes(search) ||
            student.id.toLowerCase().includes(search) ||
            student.course.toLowerCase().includes(search)
        );
    });

    if (filteredStudents.length === 0) {
        studentTable.innerHTML = `
            <tr>
                <td colspan="4" class="empty">
                    No students found.
                </td>
            </tr>
        `;

        updateSummary();
        return;
    }

    studentTable.innerHTML = filteredStudents.map(student => {

        const status = getStatus(student, attendanceDate.value);

        return `
            <tr>
                <td class="student-name">
                    ${escapeHTML(student.name)}
                </td>

                <td>${escapeHTML(student.id)}</td>

                <td>${escapeHTML(student.course || "—")}</td>

                <td>
                    <select class="status-select"
                        data-student-id="${escapeHTML(student.id)}">

                        <option value=""
                            ${status === "" ? "selected" : ""}>
                            Not Marked
                        </option>

                        <option value="Present"
                            ${status === "Present" ? "selected" : ""}>
                            Present
                        </option>

                        <option value="Absent"
                            ${status === "Absent" ? "selected" : ""}>
                            Absent
                        </option>

                    </select>
                </td>
            </tr>
        `;
    }).join("");

    updateSummary();
}

// Record attendance
studentTable.addEventListener("change", function(event) {

    if (!event.target.matches(".status-select")) {
        return;
    }

    const student = students.find(
        item => item.id === event.target.dataset.studentId
    );

    if (!student) {
        return;
    }

    student.attendance ||= {};

    student.attendance[attendanceDate.value] =
        event.target.value;

    saveStudents();

    updateSummary();
});

// Update dashboard statistics
function updateSummary() {

    const date = attendanceDate.value;

    const present = students.filter(
        student => getStatus(student, date) === "Present"
    ).length;

    const absent = students.filter(
        student => getStatus(student, date) === "Absent"
    ).length;

    const marked = present + absent;

    const rate = marked > 0
        ? Math.round((present / marked) * 100)
        : 0;

    document.getElementById("totalStudents").textContent =
        students.length;

    document.getElementById("presentCount").textContent =
        present;

    document.getElementById("absentCount").textContent =
        absent;

    document.getElementById("attendanceRate").textContent =
        rate + "%";
}

// Search students
searchInput.addEventListener("input", displayStudents);

// Change attendance date
attendanceDate.addEventListener("change", displayStudents);

// Export attendance records to CSV
document.getElementById("exportButton").addEventListener(
    "click",
    function() {

        const date = attendanceDate.value;

        const rows = [
            ["Student Name", "Student ID", "Course", "Date", "Attendance"]
        ];

        students.forEach(student => {
            rows.push([
                student.name,
                student.id,
                student.course,
                date,
                getStatus(student, date) || "Not Marked"
            ]);
        });

        const csv = rows.map(row =>
            row.map(value =>
                `"${String(value).replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(
            [csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = `attendance-${date}.csv`;

        link.click();

        URL.revokeObjectURL(url);
    }
);

// Initialise application
attendanceDate.value = getTodayDate();

document.getElementById("todayLabel").textContent =
    new Date().toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
    });

displayStudents();
