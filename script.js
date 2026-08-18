const API = "http://localhost:8080";

let allStudents = [];
let allSubjects = [];

function calculateGrade(marks) {
    if (marks >= 90) return "A+";
    if (marks >= 80) return "A";
    if (marks >= 70) return "B";
    if (marks >= 60) return "C";
    if (marks >= 50) return "D";
    return "F";
}

async function apiRequest(url, options = {}) {
    const response = await fetch(API + url, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
}

document.addEventListener("DOMContentLoaded", async () => {

    const attendanceDate =
        document.getElementById("attendanceDate");

    if (attendanceDate) {
        attendanceDate.value =
            new Date().toISOString().split("T")[0];
    }

    setupHandlers();


    // ==================== STUDENTS PAGE ====================

    if (document.getElementById("studentTableBody")) {
        await loadStudents();
    }


    // ==================== SUBJECTS PAGE ====================

    if (document.getElementById("subjectTableBody")) {
        await loadSubjects();
    }


    // ==================== ATTENDANCE PAGE ====================

    if (document.getElementById("attendanceTableBody")) {
        await loadStudents();
        await loadAttendance();
        await loadAttendanceSummary();
    }


    // ==================== MARKS PAGE ====================

    if (document.getElementById("marksTableBody")) {
        await loadStudents();
        await loadSubjects();
        await loadMarks();
    }


    // ==================== DASHBOARD ====================

    if (document.getElementById("dashboardSection")) {
        await loadDashboard();
        await loadPerformanceAnalysis();
    }

});

function setupHandlers() {
    const studentForm = document.getElementById("studentForm");
    const updateButton = document.getElementById("updateButton");
    const subjectForm = document.getElementById("subjectForm");
    const attendanceForm = document.getElementById("attendanceForm");
    const marksForm = document.getElementById("marksForm");
    const searchButton = document.getElementById("searchButton");
    const showAllButton = document.getElementById("showAllButton");
    const searchInput = document.getElementById("searchInput");

    if (studentForm) {
        studentForm.addEventListener("submit", addStudent);
    }

    if (updateButton) {
        updateButton.addEventListener("click", updateStudent);
    }

    if (subjectForm) {
        subjectForm.addEventListener("submit", addSubject);
    }

    if (attendanceForm) {
        attendanceForm.addEventListener("submit", addAttendance);
    }

    if (marksForm) {
        marksForm.addEventListener("submit", addMarks);
    }

    if (searchButton) {
        searchButton.addEventListener("click", searchStudents);
    }

    if (showAllButton) {
        showAllButton.addEventListener(
            "click",
            () => renderStudents(allStudents)
        );
    }

    if (searchInput) {
        searchInput.addEventListener("input", searchStudents);
    }
        const applyFilterButton =
        document.getElementById("applyFilterButton");

    const clearFilterButton =
        document.getElementById("clearFilterButton");

    if (applyFilterButton) {
        applyFilterButton.addEventListener(
            "click",
            applyStudentFilters
        );
    }

    if (clearFilterButton) {
        clearFilterButton.addEventListener(
            "click",
            clearStudentFilters
        );
    }    
    const applyMarksFilterButton =
        document.getElementById("applyMarksFilterButton");

    const clearMarksFilterButton =
        document.getElementById("clearMarksFilterButton");

    if (applyMarksFilterButton) {
        applyMarksFilterButton.addEventListener(
            "click",
            applyMarksFilters
        );
    }

    if (clearMarksFilterButton) {
        clearMarksFilterButton.addEventListener(
            "click",
            clearMarksFilters
        );
    }

}

// ==================== STUDENTS ====================

async function loadStudents() {
    try {
        const data = await apiRequest("/students");
        allStudents = data.students || [];

        renderStudents(allStudents);
        populateStudentDropdowns();
        populateStudentFilters();
    } catch (error) {
        showMessage("message", "Could not load students: " + error.message, true);
    }
}
function renderStudents(students) {

    const tbody =
        document.getElementById("studentTableBody");

    if (!tbody) {
        return;
    }

    tbody.innerHTML = "";

    students.forEach(student => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${student.student_id}</td>
            <td>${escapeHtml(student.student_name)}</td>
            <td>${escapeHtml(student.email)}</td>
            <td>${escapeHtml(student.department)}</td>
            <td>${student.semester}</td>
            <td>${escapeHtml(student.phone)}</td>
            <td>
                <button onclick="fillStudentForUpdate(${student.student_id})">Edit</button>
                <button onclick="viewStudentProfile(${student.student_id})">View</button>
                <button onclick="deleteStudent(${student.student_id})">Delete</button>
            </td>
        `;

        tbody.appendChild(row);
    });
}

function populateStudentDropdowns() {

    const attendanceSelect =
        document.getElementById("attendanceStudentSelect");

    const marksSelect =
        document.getElementById("marksStudentSelect");


    // ==================== ATTENDANCE DROPDOWN ====================

    if (attendanceSelect) {

        attendanceSelect.innerHTML =
            `<option value="">Select Student</option>`;

        allStudents.forEach(student => {

            attendanceSelect.add(
                new Option(
                    student.student_name,
                    student.student_id
                )
            );

        });
    }


    // ==================== MARKS DROPDOWN ====================

    if (marksSelect) {

        marksSelect.innerHTML =
            `<option value="">Select Student</option>`;

        allStudents.forEach(student => {

            marksSelect.add(
                new Option(
                    student.student_name,
                    student.student_id
                )
            );

        });
    }
}
// ==================== STUDENT FILTERS ====================

function populateStudentFilters() {

    const departmentFilter =
        document.getElementById("departmentFilter");

    const semesterFilter =
        document.getElementById("semesterFilter");

    // Get unique departments
    const departments = [
        ...new Set(
            allStudents
                .map(student => student.department)
                .filter(Boolean)
        )
    ];

    departmentFilter.innerHTML =
        '<option value="">All Departments</option>';

    departments.forEach(department => {

        const option =
            document.createElement("option");

        option.value = department;
        option.textContent = department;

        departmentFilter.appendChild(option);
    });


    // Get unique semesters
    const semesters = [
        ...new Set(
            allStudents
                .map(student => student.semester)
                .filter(Boolean)
        )
    ].sort((a, b) => a - b);

    semesterFilter.innerHTML =
        '<option value="">All Semesters</option>';

    semesters.forEach(semester => {

        const option =
            document.createElement("option");

        option.value = semester;
        option.textContent = `Semester ${semester}`;

        semesterFilter.appendChild(option);
    });
}

async function addStudent(event) {
    event.preventDefault();

    try {
        const data = await apiRequest("/students", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_name: document.getElementById("studentName").value.trim(),
                email: document.getElementById("studentEmail").value.trim(),
                department: document.getElementById("studentDepartment").value.trim(),
                semester: Number(document.getElementById("studentSemester").value),
                phone: document.getElementById("studentPhone").value.trim()
            })
        });

        showMessage("message", data.message);
        event.target.reset();
        await loadStudents();
    } catch (error) {
        showMessage("message", error.message, true);
    }
}

function fillStudentForUpdate(id) {
    const student = allStudents.find(s => s.student_id === id);
    if (!student) return;

    document.getElementById("updateStudentId").value = student.student_id;
    document.getElementById("updateStudentName").value = student.student_name;
    document.getElementById("updateStudentEmail").value = student.email;
    document.getElementById("updateStudentDepartment").value = student.department;
    document.getElementById("updateStudentSemester").value = student.semester;
    document.getElementById("updateStudentPhone").value = student.phone;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function updateStudent() {
    const id = Number(document.getElementById("updateStudentId").value);

    if (!id) {
        showMessage("updateMessage", "Enter a Student ID.", true);
        return;
    }

    try {
        const data = await apiRequest(`/students/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_name: document.getElementById("updateStudentName").value.trim(),
                email: document.getElementById("updateStudentEmail").value.trim(),
                department: document.getElementById("updateStudentDepartment").value.trim(),
                semester: Number(document.getElementById("updateStudentSemester").value),
                phone: document.getElementById("updateStudentPhone").value.trim()
            })
        });

        showMessage("updateMessage", data.message);
        await loadStudents();
    } catch (error) {
        showMessage("updateMessage", error.message, true);
    }
}

async function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) return;

    try {
        const data = await apiRequest(`/students/${id}`, { method: "DELETE" });
        showMessage("message", data.message);
        await loadStudents();
        await loadAttendance();
        await loadAttendanceSummary();
        await loadMarks();
    } catch (error) {
        showMessage("message", error.message, true);
    }
}

function searchStudents() {

    const search =
        document.getElementById("searchInput")
            .value
            .trim()
            .toLowerCase();

    const department =
        document.getElementById("departmentFilter").value;

    const semester =
        document.getElementById("semesterFilter").value;

    const attendance =
        document.getElementById("attendanceFilter").value;


    const filtered = allStudents.filter(student => {

        // Search by ID or name
        const matchesSearch =
            !search ||
            String(student.student_id)
                .includes(search) ||
            student.student_name
                .toLowerCase()
                .includes(search);


        // Department
        const matchesDepartment =
            !department ||
            student.department === department;


        // Semester
        const matchesSemester =
            !semester ||
            String(student.semester) === semester;


        // Attendance
        let matchesAttendance = true;

        if (attendance) {

            const summary =
                window.studentAttendanceSummary
                    ? window.studentAttendanceSummary[student.student_id]
                    : null;

            if (summary) {

                const percentage =
                    Number(summary.percentage || 0);

                if (attendance === "good") {
                    matchesAttendance = percentage >= 75;
                }

                if (attendance === "low") {
                    matchesAttendance = percentage < 75;
                }

            } else {

                // No attendance record
                matchesAttendance =
                    attendance === "low";
            }
        }


        return (
            matchesSearch &&
            matchesDepartment &&
            matchesSemester &&
            matchesAttendance
        );
    });


    renderStudents(filtered);
}


function applyStudentFilters() {
    searchStudents();
}


function clearStudentFilters() {

    document.getElementById("searchInput").value = "";
    document.getElementById("departmentFilter").value = "";
    document.getElementById("semesterFilter").value = "";
    document.getElementById("attendanceFilter").value = "";

    renderStudents(allStudents);
}
// ==================== STUDENT PROFILE ====================

async function viewStudentProfile(studentId) {
    try {
        const student = allStudents.find(
            student => student.student_id === studentId
        );

        if (!student) {
            alert("Student not found.");
            return;
        }

        // Load attendance summary
        const attendanceData =
            await apiRequest("/attendance/summary");

        const attendanceList =
            attendanceData.summary || [];

        const attendance = attendanceList.find(
            record => record.student_id === studentId
        );

        // Load marks
        const marksData =
            await apiRequest("/marks_detailed");

        const allMarks =
            marksData.marks || [];

        const studentMarks =
            allMarks.filter(
                mark => mark.student_id === studentId
            );

        // Show profile section
        const profileSection =
            document.getElementById("studentProfileSection");

        profileSection.style.display = "block";

        // Student information
        document.getElementById("studentProfileDetails").innerHTML = `
            <p><strong>Student ID:</strong> ${student.student_id}</p>
            <p><strong>Name:</strong> ${escapeHtml(student.student_name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(student.email)}</p>
            <p><strong>Department:</strong> ${escapeHtml(student.department)}</p>
            <p><strong>Semester:</strong> ${student.semester}</p>
            <p><strong>Phone:</strong> ${escapeHtml(student.phone)}</p>
        `;

        // Attendance information
        const attendanceBody =
            document.getElementById("profileAttendanceBody");

        if (attendance) {
            attendanceBody.innerHTML = `
                <tr>
                    <td>${attendance.present}</td>
                    <td>${attendance.absent}</td>
                    <td>${attendance.half_day}</td>
                    <td>${attendance.total}</td>
                    <td><strong>${attendance.percentage}%</strong></td>
                </tr>
            `;
        } else {
            attendanceBody.innerHTML = `
                <tr>
                    <td colspan="5">
                        No attendance records found.
                    </td>
                </tr>
            `;
        }

        // Marks information
        const marksBody =
            document.getElementById("profileMarksBody");

        marksBody.innerHTML = "";

        let totalMarks = 0;

        studentMarks.forEach(mark => {

            totalMarks += Number(mark.marks_obtained);

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${escapeHtml(mark.subject_name)}</td>
                <td>${escapeHtml(mark.subject_code)}</td>
                <td>${mark.marks_obtained}</td>
                <td>${calculateGrade(mark.marks_obtained)}</td>
            `;

            marksBody.appendChild(row);
        });

        // Average marks
        let averageMarks = 0;

        if (studentMarks.length > 0) {
            averageMarks =
                totalMarks / studentMarks.length;
        }

        document.getElementById("profileAverageMarks").textContent =
            `Average Marks: ${averageMarks.toFixed(1)}%`;

        // Scroll to profile
        profileSection.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        alert("Could not load student profile: " + error.message);
    }
}


function closeStudentProfile() {
    document.getElementById("studentProfileSection").style.display =
        "none";
}
// ==================== PERFORMANCE ANALYSIS ====================
// ==================== PERFORMANCE ANALYSIS ====================

let studentAverageChart;
let subjectAverageChart;
let gradeDistributionChart;
let attendanceMarksChart;

async function loadPerformanceAnalysis() {

    try {

        const marksData =
            await apiRequest("/marks_detailed");

        const attendanceData =
            await apiRequest("/attendance/summary");

        const marks =
            marksData.marks || [];

        const attendance =
            attendanceData.summary || [];


        // ==================== STUDENT AVERAGES ====================

        const studentData = {};

        marks.forEach(mark => {

            const studentId = mark.student_id;

            if (!studentData[studentId]) {

                studentData[studentId] = {
                    name: mark.student_name,
                    total: 0,
                    count: 0
                };

            }

            studentData[studentId].total +=
                Number(mark.marks_obtained);

            studentData[studentId].count++;

        });


        const studentNames = [];
        const studentAverages = [];

        Object.values(studentData).forEach(student => {

            studentNames.push(student.name);

            studentAverages.push(
                Number(
                    (student.total / student.count).toFixed(1)
                )
            );

        });


        // ==================== SUBJECT AVERAGES ====================

        const subjectData = {};

        marks.forEach(mark => {

            const subjectId = mark.subject_id;

            if (!subjectData[subjectId]) {

                subjectData[subjectId] = {
                    name: mark.subject_name,
                    code: mark.subject_code,
                    total: 0,
                    count: 0
                };

            }

            subjectData[subjectId].total +=
                Number(mark.marks_obtained);

            subjectData[subjectId].count++;

        });


        const subjectNames = [];
        const subjectAverages = [];

        Object.values(subjectData).forEach(subject => {

            subjectNames.push(
                `${subject.name} (${subject.code})`
            );

            subjectAverages.push(
                Number(
                    (subject.total / subject.count).toFixed(1)
                )
            );

        });


        // ==================== GRADE DISTRIBUTION ====================

        const grades = {
            "A+": 0,
            "A": 0,
            "B": 0,
            "C": 0,
            "D": 0,
            "F": 0
        };

        marks.forEach(mark => {

            const grade =
                calculateGrade(
                    Number(mark.marks_obtained)
                );

            grades[grade]++;

        });


        // ==================== ATTENDANCE VS MARKS ====================

        const attendanceMap = {};

        attendance.forEach(student => {

            attendanceMap[student.student_id] =
                Number(student.percentage || 0);

        });


        const studentMarkData = {};

        marks.forEach(mark => {

            const studentId = mark.student_id;

            if (!studentMarkData[studentId]) {

                studentMarkData[studentId] = {
                    name: mark.student_name,
                    total: 0,
                    count: 0
                };

            }

            studentMarkData[studentId].total +=
                Number(mark.marks_obtained);

            studentMarkData[studentId].count++;

        });


        const attendanceMarksPoints = [];

        Object.entries(studentMarkData).forEach(
            ([studentId, student]) => {

                if (
                    attendanceMap[studentId] !== undefined
                ) {

                    const average =
                        student.total / student.count;

                    attendanceMarksPoints.push({
                        x: Number(
                            attendanceMap[studentId]
                        ),
                        y: Number(
                            average.toFixed(1)
                        )
                    });

                }

            }
        );


        // ==================== DESTROY OLD CHARTS ====================

        if (studentAverageChart) {
            studentAverageChart.destroy();
        }

        if (subjectAverageChart) {
            subjectAverageChart.destroy();
        }

        if (gradeDistributionChart) {
            gradeDistributionChart.destroy();
        }

        if (attendanceMarksChart) {
            attendanceMarksChart.destroy();
        }


        // ==================== STUDENT AVERAGE CHART ====================

        const studentCanvas =
            document.getElementById(
                "studentAverageChart"
            );

        studentAverageChart =
            new Chart(studentCanvas, {

                type: "bar",

                data: {

                    labels: studentNames,

                    datasets: [{
                        label: "Average Marks",
                        data: studentAverages
                    }]

                },

                options: {

                    responsive: true,

                    scales: {

                        y: {
                            beginAtZero: true,
                            max: 100,
                            title: {
                                display: true,
                                text: "Marks (%)"
                            }
                        }

                    }

                }

            });


        // ==================== SUBJECT AVERAGE CHART ====================

        const subjectCanvas =
            document.getElementById(
                "subjectAverageChart"
            );

        subjectAverageChart =
            new Chart(subjectCanvas, {

                type: "bar",

                data: {

                    labels: subjectNames,

                    datasets: [{
                        label: "Average Marks",
                        data: subjectAverages
                    }]

                },

                options: {

                    responsive: true,

                    scales: {

                        y: {
                            beginAtZero: true,
                            max: 100,
                            title: {
                                display: true,
                                text: "Average Marks (%)"
                            }
                        }

                    }

                }

            });


        // ==================== GRADE DISTRIBUTION ====================

        const gradeCanvas =
            document.getElementById(
                "gradeDistributionChart"
            );

        gradeDistributionChart =
            new Chart(gradeCanvas, {

                type: "doughnut",

                data: {

                    labels: Object.keys(grades),

                    datasets: [{

                        label: "Grade Distribution",

                        data: Object.values(grades)

                    }]

                },

                options: {

                    responsive: true,

                    plugins: {

                        legend: {
                            position: "right"
                        }

                    }

                }

            });


        // ==================== ATTENDANCE VS MARKS ====================

        const attendanceCanvas =
            document.getElementById(
                "attendanceMarksChart"
            );

        attendanceMarksChart =
            new Chart(attendanceCanvas, {

                type: "scatter",

                data: {

                    datasets: [{

                        label: "Students",

                        data: attendanceMarksPoints

                    }]

                },

                options: {

                    responsive: true,

                    scales: {

                        x: {

                            min: 0,
                            max: 100,

                            title: {
                                display: true,
                                text: "Attendance (%)"
                            }

                        },

                        y: {

                            min: 0,
                            max: 100,

                            title: {
                                display: true,
                                text: "Average Marks (%)"
                            }

                        }

                    }

                }

            });

    }

    catch (error) {

        console.error(
            "Could not load performance charts:",
            error
        );

    }

}

// ==================== SUBJECTS ====================

async function loadSubjects() {
    try {
        const data = await apiRequest("/subjects");
        allSubjects = data.subjects || [];

        renderSubjects();
        populateSubjectDropdown();
    } catch (error) {
        showMessage("subjectMessage", "Could not load subjects: " + error.message, true);
    }
}

function renderSubjects() {

    const tbody =
        document.getElementById("subjectTableBody");

    if (!tbody) {
        return;
    }

    tbody.innerHTML = "";

    allSubjects.forEach(subject => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${subject.subject_id}</td>
            <td>${escapeHtml(subject.subject_name)}</td>
            <td>${escapeHtml(subject.subject_code)}</td>
            <td>
                <button onclick="editSubject(${subject.subject_id})">Edit</button>
                <button onclick="deleteSubject(${subject.subject_id})">Delete</button>
            </td>
        `;

        tbody.appendChild(row);
    });
}
function populateSubjectDropdown() {

    const select =
        document.getElementById("marksSubjectSelect");

    if (!select) {
        return;
    }

    select.innerHTML =
        `<option value="">Select Subject</option>`;

    allSubjects.forEach(subject => {

        select.add(
            new Option(
                `${subject.subject_name} (${subject.subject_code})`,
                subject.subject_id
            )
        );

    });
}

async function addSubject(event) {
    event.preventDefault();

    try {
        const data = await apiRequest("/subjects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                subject_name: document.getElementById("subjectName").value.trim(),
                subject_code: document.getElementById("subjectCode").value.trim()
            })
        });

        showMessage("subjectMessage", data.message);
        event.target.reset();
        await loadSubjects();
    } catch (error) {
        showMessage("subjectMessage", error.message, true);
    }
}

async function editSubject(id) {
    const subject = allSubjects.find(s => s.subject_id === id);
    if (!subject) return;

    const name = prompt("Enter subject name:", subject.subject_name);
    if (name === null) return;

    const code = prompt("Enter subject code:", subject.subject_code);
    if (code === null) return;

    try {
        const data = await apiRequest(`/subjects/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                subject_name: name.trim(),
                subject_code: code.trim()
            })
        });

        showMessage("subjectMessage", data.message);
        await loadSubjects();
        await loadMarks();
    } catch (error) {
        showMessage("subjectMessage", error.message, true);
    }
}

async function deleteSubject(id) {
    if (!confirm("Delete this subject? This may fail if marks use this subject.")) return;

    try {
        const data = await apiRequest(`/subjects/${id}`, { method: "DELETE" });
        showMessage("subjectMessage", data.message);
        await loadSubjects();
        await loadMarks();
    } catch (error) {
        showMessage("subjectMessage", error.message, true);
    }
}

// ==================== ATTENDANCE ====================

async function loadAttendance() {
    try {
        const data = await apiRequest("/attendance");
        const tbody = document.getElementById("attendanceTableBody");

        tbody.innerHTML = "";

        (data.attendance || []).forEach(record => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${record.attendance_id}</td>
                <td>${escapeHtml(record.student_name)}</td>
                <td>${record.attendance_date}</td>
                <td>${escapeHtml(record.status)}</td>
                <td>
                    <button onclick="updateAttendance(${record.attendance_id}, '${record.status}')">Edit</button>
                    <button onclick="deleteAttendance(${record.attendance_id})">Delete</button>
                </td>
            `;

            tbody.appendChild(row);
        });
    } catch (error) {
        showMessage("attendanceMessage", "Could not load attendance: " + error.message, true);
    }
}

async function addAttendance(event) {
    event.preventDefault();

    try {
        const data = await apiRequest("/attendance", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_id: Number(document.getElementById("attendanceStudentSelect").value),
                attendance_date: document.getElementById("attendanceDate").value,
                status: document.getElementById("attendanceStatus").value
            })
        });

        showMessage("attendanceMessage", data.message);
        event.target.reset();
        document.getElementById("attendanceDate").value =
            new Date().toISOString().split("T")[0];

        await loadAttendance();
        await loadAttendanceSummary();
    } catch (error) {
        showMessage("attendanceMessage", error.message, true);
    }
}

async function updateAttendance(id, currentStatus) {
    const newStatus = prompt(
        "Enter new status: Present, Absent, or Half Day",
        currentStatus
    );

    if (newStatus === null) return;

    if (!["Present", "Absent", "Half Day"].includes(newStatus)) {
        alert("Please enter exactly: Present, Absent, or Half Day");
        return;
    }

    try {
        const data = await apiRequest(`/attendance/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus })
        });

        showMessage("attendanceMessage", data.message);
        await loadAttendance();
        await loadAttendanceSummary();
    } catch (error) {
        showMessage("attendanceMessage", error.message, true);
    }
}

async function deleteAttendance(id) {
    if (!confirm("Delete this attendance record?")) return;

    try {
        const data = await apiRequest(`/attendance/${id}`, { method: "DELETE" });
        showMessage("attendanceMessage", data.message);
        await loadAttendance();
        await loadAttendanceSummary();
    } catch (error) {
        showMessage("attendanceMessage", error.message, true);
    }
}

async function loadAttendanceSummary() {
    try {
        const data = await apiRequest("/attendance/summary");
        window.studentAttendanceSummary = {};

        (data.summary || []).forEach(summary => {
            window.studentAttendanceSummary[summary.student_id] = summary;
        });
        const tbody = document.getElementById("attendanceSummaryBody");

        tbody.innerHTML = "";

        (data.summary || []).forEach(sum => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${sum.student_id}</td>
                <td>${escapeHtml(sum.student_name)}</td>
                <td>${sum.present}</td>
                <td>${sum.absent}</td>
                <td>${sum.half_day}</td>
                <td>${sum.total}</td>
                <td><strong>${sum.percentage}%</strong></td>
            `;

            tbody.appendChild(row);
        });
    } catch (error) {
        showMessage("attendanceMessage", "Could not load summary: " + error.message, true);
    }
}

// ==================== MARKS ====================



async function loadMarks() {
    try {
        const data = await apiRequest("/marks_detailed");

        allMarks = data.marks || [];

        populateMarksFilters();

        renderMarks(allMarks);

    } catch (error) {
        showMessage(
            "marksMessage",
            "Could not load marks: " + error.message,
            true
        );
    }
}

function renderMarks(marks) {

    const tbody = document.getElementById("marksTableBody");

    tbody.innerHTML = "";

    (marks || []).forEach(mark => {

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHtml(mark.student_name)}</td>
            <td>${escapeHtml(mark.subject_name)}</td>
            <td>${escapeHtml(mark.subject_code)}</td>
            <td>${mark.marks_obtained}</td>
            <td>${calculateGrade(mark.marks_obtained)}</td>
            <td>
                <button onclick="updateMarks(${mark.mark_id}, ${mark.marks_obtained})">
                    Edit
                </button>

                <button onclick="deleteMarks(${mark.mark_id})">
                    Delete
                </button>
            </td>
        `;

        tbody.appendChild(row);
    });
}

// ==================== MARKS FILTERS ====================

let allMarks = [];

function populateMarksFilters() {

    const subjectFilter =
        document.getElementById("marksSubjectFilter");

    const gradeFilter =
        document.getElementById("marksGradeFilter");

    // Get unique subjects
    const subjects = [
        ...new Map(
            allMarks.map(mark => [
                mark.subject_id,
                {
                    id: mark.subject_id,
                    name: mark.subject_name
                }
            ])
        ).values()
    ];

    subjectFilter.innerHTML =
        '<option value="">All Subjects</option>';

    subjects.forEach(subject => {

        const option =
            document.createElement("option");

        option.value = subject.id;
        option.textContent = subject.name;

        subjectFilter.appendChild(option);
    });


    // Add grade options
    const grades = ["A+", "A", "B", "C", "D", "F"];

    gradeFilter.innerHTML =
        '<option value="">All Grades</option>';

    grades.forEach(grade => {

        const option =
            document.createElement("option");

        option.value = grade;
        option.textContent = grade;

        gradeFilter.appendChild(option);
    });
}


function applyMarksFilters() {

    const subject =
        document.getElementById("marksSubjectFilter").value;

    const grade =
        document.getElementById("marksGradeFilter").value;

    const filtered = allMarks.filter(mark => {

        const matchesSubject =
            !subject ||
            String(mark.subject_id) === subject;

        const matchesGrade =
            !grade ||
            calculateGrade(mark.marks_obtained) === grade;

        return matchesSubject && matchesGrade;
    });

    renderMarks(filtered);
}


function clearMarksFilters() {

    document.getElementById("marksSubjectFilter").value = "";
    document.getElementById("marksGradeFilter").value = "";

    renderMarks(allMarks);
}

async function addMarks(event) {
    event.preventDefault();

    try {
        const data = await apiRequest("/marks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                student_id: Number(document.getElementById("marksStudentSelect").value),
                subject_id: Number(document.getElementById("marksSubjectSelect").value),
                marks_obtained: Number(document.getElementById("marksObtained").value)
            })
        });

        showMessage("marksMessage", data.message);
        event.target.reset();
        await loadMarks();
    } catch (error) {
        showMessage("marksMessage", error.message, true);
    }
}

async function updateMarks(id, currentMarks) {
    const newMarks = prompt("Enter updated marks (0-100):", currentMarks);

    if (newMarks === null) return;

    const marks = Number(newMarks);

    if (!Number.isInteger(marks) || marks < 0 || marks > 100) {
        alert("Marks must be an integer between 0 and 100.");
        return;
    }

    try {
        const data = await apiRequest(`/marks/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ marks_obtained: marks })
        });

        showMessage("marksMessage", data.message);
        await loadMarks();
    } catch (error) {
        showMessage("marksMessage", error.message, true);
    }
}

async function deleteMarks(id) {
    if (!confirm("Delete this mark record?")) return;

    try {
        const data = await apiRequest(`/marks/${id}`, { method: "DELETE" });
        showMessage("marksMessage", data.message);
        await loadMarks();
    } catch (error) {
        showMessage("marksMessage", error.message, true);
    }
}
// ==================== DASHBOARD ====================

async function loadDashboard() {
    try {
        const studentsData = await apiRequest("/students");
        const subjectsData = await apiRequest("/subjects");
        const attendanceData = await apiRequest("/attendance/summary");
        const marksData = await apiRequest("/marks_detailed");

        const students = studentsData.students || [];
        const subjects = subjectsData.subjects || [];
        const attendance = attendanceData.summary || [];
        const marks = marksData.marks || [];

        // Total students
        document.getElementById("totalStudents").textContent =
            students.length;

        // Total subjects
        document.getElementById("totalSubjects").textContent =
            subjects.length;

        // Average marks
        let averageMarks = 0;

        if (marks.length > 0) {
            const totalMarks = marks.reduce(
                (sum, mark) => sum + Number(mark.marks_obtained),
                0
            );

            averageMarks = totalMarks / marks.length;
        }

        document.getElementById("averageMarks").textContent =
            averageMarks.toFixed(1) + "%";

        // Average attendance
        let averageAttendance = 0;

        if (attendance.length > 0) {
            const totalAttendance = attendance.reduce(
                (sum, student) => sum + Number(student.percentage || 0),
                0
            );

            averageAttendance = totalAttendance / attendance.length;
        }

        document.getElementById("averageAttendance").textContent =
            averageAttendance.toFixed(1) + "%";

        // Students below 75% attendance
        const lowAttendance = attendance.filter(
            student => Number(student.percentage || 0) < 75
        );

        document.getElementById("lowAttendanceStudents").textContent =
            lowAttendance.length;

        // Failed students
        const failedStudents = marks.filter(
            mark => Number(mark.marks_obtained) < 50
        );

        const failedStudentIds = new Set(
            failedStudents.map(mark => mark.student_id)
        );

        document.getElementById("failedStudents").textContent =
            failedStudentIds.size;

    } catch (error) {
        console.error("Could not load dashboard:", error);
    }
}

// ==================== HELPERS ====================

function showMessage(elementId, text, isError = false) {
    const element = document.getElementById(elementId);

    if (!element) {
        return;
    }

    element.textContent = text;
    element.className = isError ? "message error" : "message success";
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
