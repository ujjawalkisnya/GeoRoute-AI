#include <bits/stdc++.h>
using namespace std;

const double EARTH_RADIUS = 6371.0;
const double PI = 3.14159265358979323846;

// 1. Convert degree to radian
double toRadians(double degree) {
    return degree * PI / 180.0;
}

// 2. Haversine Formula
double haversine(double lat1, double lon1,
                 double lat2, double lon2) {

    double dLat = toRadians(lat2 - lat1);
    double dLon = toRadians(lon2 - lon1);

    double a = sin(dLat / 2) * sin(dLat / 2)
             + cos(toRadians(lat1))
             * cos(toRadians(lat2))
             * sin(dLon / 2) * sin(dLon / 2);

    a = max(0.0, min(1.0, a));

    return 2 * EARTH_RADIUS * asin(sqrt(a));
}

// 3. Calculate total closed tour distance
double tourLength(
    const vector<int>& tour,
    const vector<vector<double>>& dist
) {
    double total = 0;
    int n = tour.size();

    for (int i = 0; i < n; i++) {
        total += dist[tour[i]][tour[(i + 1) % n]];
    }

    return total;
}

// 4. Nearest Neighbour Algorithm
vector<int> nearestNeighbour(
    const vector<vector<double>>& dist
) {
    int n = dist.size();

    vector<int> tour = {0};
    vector<bool> visited(n, false);

    visited[0] = true;

    for (int k = 1; k < n; k++) {

        int current = tour.back();
        int best = -1;

        for (int j = 0; j < n; j++) {

            if (!visited[j] &&
                (best == -1 ||
                 dist[current][j] < dist[current][best])) {

                best = j;
            }
        }

        tour.push_back(best);
        visited[best] = true;
    }

    return tour;
}

// 5. 2-Opt Optimization
void twoOpt(
    vector<int>& tour,
    const vector<vector<double>>& dist
) {
    int n = tour.size();

    if (n < 4) return;

    bool improved = true;

    while (improved) {

        improved = false;

        for (int i = 1; i < n - 1 && !improved; i++) {

            for (int j = i + 1; j < n; j++) {

                int a = tour[i - 1];
                int b = tour[i];
                int c = tour[j];
                int e = tour[(j + 1) % n];

                double oldDistance =
                    dist[a][b] + dist[c][e];

                double newDistance =
                    dist[a][c] + dist[b][e];

                if (newDistance < oldDistance - 1e-9) {

                    reverse(
                        tour.begin() + i,
                        tour.begin() + j + 1
                    );

                    improved = true;
                    break;
                }
            }
        }
    }
}

// 6. Main Function
int main() {

    // Read input.txt
    ifstream fin("input.txt");

    if (!fin) {
        cerr << "ERROR: Cannot open input.txt\n";
        cerr << "Run program from solver folder.\n";
        return 1;
    }

    int n;

    if (!(fin >> n) || n <= 0) {
        cerr << "ERROR: Invalid number of places.\n";
        return 1;
    }

    vector<double> lat(n), lon(n);

    // Read coordinates
    for (int i = 0; i < n; i++) {

        if (!(fin >> lat[i] >> lon[i])) {
            cerr << "ERROR: Invalid coordinates at place "
                 << i + 1 << "\n";
            return 1;
        }

        if (!isfinite(lat[i]) || !isfinite(lon[i]) ||
            lat[i] < -90 || lat[i] > 90 ||
            lon[i] < -180 || lon[i] > 180) {

            cerr << "ERROR: Coordinate out of range.\n";
            return 1;
        }
    }

    fin.close();

    // 7. Distance Matrix
    vector<vector<double>> dist(
        n, vector<double>(n, 0)
    );

    for (int i = 0; i < n; i++) {

        for (int j = 0; j < n; j++) {

            dist[i][j] = haversine(
                lat[i], lon[i],
                lat[j], lon[j]
            );
        }
    }

    // 8. Nearest Neighbour
    vector<int> tour = nearestNeighbour(dist);

    double before = tourLength(tour, dist);

    // 9. 2-Opt
    twoOpt(tour, dist);

    double after = tourLength(tour, dist);

    // 10. Final Output
    cout << fixed << setprecision(3);

    cout << "\nGeoRoute AI - Day 1 Solver\n";
    cout << "-----------------------------\n";

    cout << "Places loaded: " << n << "\n";

    cout << "NN Distance: "
         << before << " km\n";

    cout << "2-Opt Distance: "
         << after << " km\n";

    cout << "Distance Saved: "
         << max(0.0, before - after) << " km\n";

    cout << "\nOptimized Route:\n";

    for (int i = 0; i < n; i++) {

        cout << tour[i] + 1;

        if (i != n - 1)
            cout << " -> ";
    }

    cout << " -> " << tour[0] + 1;

    cout << "\n";

    return 0;
}