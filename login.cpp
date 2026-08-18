#include <iostream>
#include <string>
#include <libpq-fe.h>

#include "login.h"

using namespace std;

bool authenticateUser(
    const string& username,
    const string& password
) {
    const char* conninfo =
        "host=localhost "
        "port=5432 "
        "dbname=smart_student_management "
        "user=postgres "
        "password=hihi";

    PGconn* conn = PQconnectdb(conninfo);

    if (PQstatus(conn) != CONNECTION_OK) {
        cerr << "Database connection failed: "
             << PQerrorMessage(conn) << endl;

        PQfinish(conn);
        return false;
    }

    const char* paramValues[2];

    paramValues[0] = username.c_str();
    paramValues[1] = password.c_str();

    PGresult* result = PQexecParams(
        conn,
        "SELECT admin_id FROM admin_users "
        "WHERE username = $1 AND password = $2",
        2,
        nullptr,
        paramValues,
        nullptr,
        nullptr,
        0
    );

    if (PQresultStatus(result) != PGRES_TUPLES_OK) {
        cerr << "Login query failed: "
             << PQerrorMessage(conn) << endl;

        PQclear(result);
        PQfinish(conn);

        return false;
    }

    bool authenticated = (PQntuples(result) > 0);

    PQclear(result);
    PQfinish(conn);

    return authenticated;
}