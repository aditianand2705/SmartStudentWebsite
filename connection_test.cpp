

#include <iostream>
#include <pqxx/pqxx>

using namespace std;

int main()
{
    try
    {
        pqxx::connection conn(
            "host=localhost "
            "port=5432 "
            "dbname=smart_student_management "
            "user=postgres "
            "password=hihi"
        );

        cout << "Connected to PostgreSQL successfully!" << endl;

        conn.close();
    }
    catch (const exception &e)
    {
        cerr << "Connection failed: " << e.what() << endl;
    }

    return 0;
}
