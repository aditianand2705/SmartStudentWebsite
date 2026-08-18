#include "crow.h"
#include <iostream>
#include <string>
#include <pqxx/pqxx>
#include"login.h"

using namespace std;

const string DB_CONN =
    "host=localhost "
    "port=5432 "
    "dbname=smart_student_management "
    "user=postgres "
    "password=hihi";

int main()
{
    crow::App<crow::CORSHandler> app;

    auto& cors = app.get_middleware<crow::CORSHandler>();
    cors.global()
        .headers("Content-Type")
        .methods(
            crow::HTTPMethod::Get,
            crow::HTTPMethod::Post,
            crow::HTTPMethod::Put,
            crow::HTTPMethod::Delete,
            crow::HTTPMethod::Options
        );

    CROW_ROUTE(app, "/")
    ([]()
    {
        crow::response res("Smart Student Management Backend is running!");
        res.set_header("Access-Control-Allow-Origin", "*");
        return res;
    });


    CROW_ROUTE(app, "/login")
    .methods(crow::HTTPMethod::POST)
    ([](const crow::request& req)
    {
        auto body = crow::json::load(req.body);

        crow::response res;

        res.set_header("Access-Control-Allow-Origin", "*");
        res.set_header("Access-Control-Allow-Headers", "Content-Type");
        res.set_header("Access-Control-Allow-Methods", "POST, OPTIONS");

        if (!body)
        {
            res.code = 400;
            res.write("{\"success\":false,\"message\":\"Invalid JSON\"}");
            return res;
        }

        string username = body["username"].s();
        string password = body["password"].s();

        bool authenticated =
            authenticateUser(username, password);

        if (authenticated)
        {
            res.code = 200;
            res.write("{\"success\":true,\"message\":\"Login successful\"}");
        }
        else
        {
            res.code = 401;
            res.write("{\"success\":false,\"message\":\"Invalid username or password\"}");
        }

        return res;
    });

    // ==================== STUDENTS ====================

    CROW_ROUTE(app, "/students").methods(crow::HTTPMethod::Get)
    ([]()
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec(
                "SELECT student_id, student_name, email, department, semester, phone "
                "FROM students ORDER BY student_id"
            );

            crow::json::wvalue response;
            response["students"] = crow::json::wvalue::list();

            int i = 0;
            for (const auto& row : result)
            {
                response["students"][i]["student_id"] = row["student_id"].as<int>();
                response["students"][i]["student_name"] = row["student_name"].c_str();
                response["students"][i]["email"] = row["email"].c_str();
                response["students"][i]["department"] = row["department"].c_str();
                response["students"][i]["semester"] = row["semester"].as<int>();
                response["students"][i]["phone"] = row["phone"].c_str();
                i++;
            }

            tx.commit();
            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/students").methods(crow::HTTPMethod::Post)
    ([](const crow::request& req)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            string name = body["student_name"].s();
            string email = body["email"].s();
            string department = body["department"].s();
            int semester = body["semester"].i();
            string phone = body["phone"].s();

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            tx.exec_params(
                "INSERT INTO students "
                "(student_name, email, department, semester, phone) "
                "VALUES ($1, $2, $3, $4, $5)",
                name, email, department, semester, phone
            );

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Student added successfully";

            crow::response res(response);
            res.code = 201;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/students/<int>").methods(crow::HTTPMethod::Put)
    ([](const crow::request& req, int student_id)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            string name = body["student_name"].s();
            string email = body["email"].s();
            string department = body["department"].s();
            int semester = body["semester"].i();
            string phone = body["phone"].s();

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "UPDATE students SET "
                "student_name=$1, email=$2, department=$3, semester=$4, phone=$5 "
                "WHERE student_id=$6",
                name, email, department, semester, phone, student_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Student not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Student updated successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/students/<int>").methods(crow::HTTPMethod::Delete)
    ([](int student_id)
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "DELETE FROM students WHERE student_id=$1", student_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Student not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Student deleted successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    // ==================== SUBJECTS ====================

    CROW_ROUTE(app, "/subjects").methods(crow::HTTPMethod::Get)
    ([]()
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec(
                "SELECT subject_id, subject_name, subject_code "
                "FROM subjects ORDER BY subject_id"
            );

            crow::json::wvalue response;
            response["subjects"] = crow::json::wvalue::list();

            int i = 0;
            for (const auto& row : result)
            {
                response["subjects"][i]["subject_id"] = row["subject_id"].as<int>();
                response["subjects"][i]["subject_name"] = row["subject_name"].c_str();
                response["subjects"][i]["subject_code"] = row["subject_code"].c_str();
                i++;
            }

            tx.commit();

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/subjects").methods(crow::HTTPMethod::Post)
    ([](const crow::request& req)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            string name = body["subject_name"].s();
            string code = body["subject_code"].s();

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            tx.exec_params(
                "INSERT INTO subjects (subject_name, subject_code) VALUES ($1, $2)",
                name, code
            );

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Subject added successfully";

            crow::response res(response);
            res.code = 201;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/subjects/<int>").methods(crow::HTTPMethod::Put)
    ([](const crow::request& req, int subject_id)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            string name = body["subject_name"].s();
            string code = body["subject_code"].s();

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "UPDATE subjects SET subject_name=$1, subject_code=$2 "
                "WHERE subject_id=$3",
                name, code, subject_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Subject not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Subject updated successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/subjects/<int>").methods(crow::HTTPMethod::Delete)
    ([](int subject_id)
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "DELETE FROM subjects WHERE subject_id=$1", subject_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Subject not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Subject deleted successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    // ==================== ATTENDANCE ====================

    CROW_ROUTE(app, "/attendance").methods(crow::HTTPMethod::Post)
    ([](const crow::request& req)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            int student_id = body["student_id"].i();
            string date = body["attendance_date"].s();
            string status = body["status"].s();

            if (status != "Present" && status != "Absent" && status != "Half Day")
                return crow::response(400, "{\"error\":\"Invalid attendance status\"}");

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            tx.exec_params(
                "INSERT INTO attendance (student_id, attendance_date, status) "
                "VALUES ($1, $2, $3)",
                student_id, date, status
            );

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Attendance added successfully";

            crow::response res(response);
            res.code = 201;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/attendance").methods(crow::HTTPMethod::Get)
    ([]()
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec(
                "SELECT a.attendance_id, a.student_id, s.student_name, "
                "a.attendance_date, a.status "
                "FROM attendance a "
                "JOIN students s ON a.student_id=s.student_id "
                "ORDER BY a.attendance_date DESC, a.attendance_id DESC"
            );

            crow::json::wvalue response;
            response["attendance"] = crow::json::wvalue::list();

            int i = 0;
            for (const auto& row : result)
            {
                response["attendance"][i]["attendance_id"] = row["attendance_id"].as<int>();
                response["attendance"][i]["student_id"] = row["student_id"].as<int>();
                response["attendance"][i]["student_name"] = row["student_name"].c_str();
                response["attendance"][i]["attendance_date"] = row["attendance_date"].c_str();
                response["attendance"][i]["status"] = row["status"].c_str();
                i++;
            }

            tx.commit();

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/attendance/<int>").methods(crow::HTTPMethod::Put)
    ([](const crow::request& req, int attendance_id)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            string status = body["status"].s();

            if (status != "Present" && status != "Absent" && status != "Half Day")
                return crow::response(400, "{\"error\":\"Invalid attendance status\"}");

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "UPDATE attendance SET status=$1 WHERE attendance_id=$2",
                status, attendance_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Attendance record not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Attendance updated successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/attendance/<int>").methods(crow::HTTPMethod::Delete)
    ([](int attendance_id)
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "DELETE FROM attendance WHERE attendance_id=$1", attendance_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Attendance record not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Attendance deleted successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/attendance/summary").methods(crow::HTTPMethod::Get)
    ([]()
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec(
                "SELECT s.student_id, s.student_name, "
                "COUNT(CASE WHEN a.status='Present' THEN 1 END) AS present_count, "
                "COUNT(CASE WHEN a.status='Absent' THEN 1 END) AS absent_count, "
                "COUNT(CASE WHEN a.status='Half Day' THEN 1 END) AS half_day_count, "
                "COUNT(a.attendance_id) AS total_days, "
                "ROUND(((COUNT(CASE WHEN a.status='Present' THEN 1 END) + "
                "0.5 * COUNT(CASE WHEN a.status='Half Day' THEN 1 END))::DECIMAL / "
                "NULLIF(COUNT(a.attendance_id),0)) * 100, 2) AS percentage "
                "FROM students s "
                "LEFT JOIN attendance a ON s.student_id=a.student_id "
                "GROUP BY s.student_id, s.student_name "
                "ORDER BY s.student_id"
            );

            crow::json::wvalue response;
            response["summary"] = crow::json::wvalue::list();

            int i = 0;
            for (const auto& row : result)
            {
                response["summary"][i]["student_id"] = row["student_id"].as<int>();
                response["summary"][i]["student_name"] = row["student_name"].c_str();
                response["summary"][i]["present"] = row["present_count"].as<int>();
                response["summary"][i]["absent"] = row["absent_count"].as<int>();
                response["summary"][i]["half_day"] = row["half_day_count"].as<int>();
                response["summary"][i]["total"] = row["total_days"].as<int>();
                response["summary"][i]["percentage"] =
                    row["percentage"].is_null() ? 0.0 : row["percentage"].as<double>();
                i++;
            }

            tx.commit();

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    // ==================== MARKS ====================

    CROW_ROUTE(app, "/marks").methods(crow::HTTPMethod::Post)
    ([](const crow::request& req)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            int student_id = body["student_id"].i();
            int subject_id = body["subject_id"].i();
            int marks = body["marks_obtained"].i();

            if (marks < 0 || marks > 100)
                return crow::response(400, "{\"error\":\"Marks must be between 0 and 100\"}");

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            tx.exec_params(
                "INSERT INTO marks (student_id, subject_id, marks_obtained) "
                "VALUES ($1, $2, $3)",
                student_id, subject_id, marks
            );

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Marks added successfully";

            crow::response res(response);
            res.code = 201;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/marks_detailed").methods(crow::HTTPMethod::Get)
    ([]()
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec(
                "SELECT m.mark_id, m.student_id, m.subject_id, "
                "s.student_name, sub.subject_name, sub.subject_code, "
                "m.marks_obtained "
                "FROM marks m "
                "JOIN students s ON m.student_id=s.student_id "
                "JOIN subjects sub ON m.subject_id=sub.subject_id "
                "ORDER BY m.mark_id"
            );

            crow::json::wvalue response;
            response["marks"] = crow::json::wvalue::list();

            int i = 0;
            for (const auto& row : result)
            {
                response["marks"][i]["mark_id"] = row["mark_id"].as<int>();
                response["marks"][i]["student_id"] = row["student_id"].as<int>();
                response["marks"][i]["subject_id"] = row["subject_id"].as<int>();
                response["marks"][i]["student_name"] = row["student_name"].c_str();
                response["marks"][i]["subject_name"] = row["subject_name"].c_str();
                response["marks"][i]["subject_code"] = row["subject_code"].c_str();
                response["marks"][i]["marks_obtained"] = row["marks_obtained"].as<int>();
                i++;
            }

            tx.commit();

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/marks/<int>").methods(crow::HTTPMethod::Put)
    ([](const crow::request& req, int mark_id)
    {
        try
        {
            auto body = crow::json::load(req.body);
            if (!body)
                return crow::response(400, "{\"error\":\"Invalid JSON\"}");

            int marks = body["marks_obtained"].i();

            if (marks < 0 || marks > 100)
                return crow::response(400, "{\"error\":\"Marks must be between 0 and 100\"}");

            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "UPDATE marks SET marks_obtained=$1 WHERE mark_id=$2",
                marks, mark_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Mark record not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Marks updated successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    CROW_ROUTE(app, "/marks/<int>").methods(crow::HTTPMethod::Delete)
    ([](int mark_id)
    {
        try
        {
            pqxx::connection conn(DB_CONN);
            pqxx::work tx(conn);

            auto result = tx.exec_params(
                "DELETE FROM marks WHERE mark_id=$1", mark_id
            );

            if (result.affected_rows() == 0)
                return crow::response(404, "{\"error\":\"Mark record not found\"}");

            tx.commit();

            crow::json::wvalue response;
            response["message"] = "Marks deleted successfully";

            crow::response res(response);
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
        catch (const exception& e)
        {
            crow::json::wvalue error;
            error["error"] = e.what();
            crow::response res(error);
            res.code = 500;
            res.set_header("Access-Control-Allow-Origin", "*");
            return res;
        }
    });

    cout << "Smart Student Management Backend running on http://localhost:8080" << endl;
    app.port(8080).multithreaded().run();
}
