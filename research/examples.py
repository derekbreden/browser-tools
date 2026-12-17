"""Synthetic inputs and independently specified answers for browser tool trials."""


def examples():
    events = [
        "E3,Bookbinding,14:00,41.87830,-87.62010",
        "E4,Ink,09:00,41.87831,-87.62010",
        "E2,Paper folding,11:00,41.87830,-87.62010",
        "E5,Carving,11:00,41.87900,-87.62100",
        "E1,Sketching,09:00,41.87830,-87.62010",
        "E6,Weaving,13:00,41.87900,-87.62200",
    ]
    header = "event_id,event,time,latitude,longitude\n"
    return {
        "shirt-tally": [
            ["orders.csv", """order_id,customer,item,size,color,quantity
0012,Sample A,Shirt,Adult M,Navy,3
12,Sample B,Shirt,Adult M,Navy,2
0012,Sample A,Shirt,Youth M,Navy,1
"""],
            ["expected-supplier.csv", """item,size,color,quantity
Shirt,Adult M,Navy,5
Shirt,Youth M,Navy,1
"""],
            ["expected-pickup.txt", """Order 0012 · Sample A
3 × Navy Shirt · Adult M
1 × Navy Shirt · Youth M

Order 12 · Sample B
2 × Navy Shirt · Adult M
"""],
        ],
        "thread-pairs": [
            ["patterns.csv", """pattern,thread
A,310
A,321
B,310
B,444
B,444
C,444
C,699
"""],
            ["on-hand.txt", "321\n310\n"],
            ["expected-pairs.csv", """pair,new_color_count,colors_to_buy
A+B,1,444
A+C,2,444 699
B+C,2,444 699
"""],
        ],
        "my-maps-shared-pins": [
            ["events.csv", header + "\n".join(events) + "\n"],
            ["events-reversed.csv", header + "\n".join(reversed(events)) + "\n"],
            ["expected-pins.csv", """pin_id,latitude,longitude,sessions
P1,41.87830,-87.62010,09:00 Sketching | 11:00 Paper folding | 14:00 Bookbinding
P2,41.87831,-87.62010,09:00 Ink
P3,41.87900,-87.62100,11:00 Carving
P4,41.87900,-87.62200,13:00 Weaving
"""],
            ["expected-mapping.csv", "event_id,pin_id\nE1,P1\nE2,P1\nE3,P1\nE4,P2\nE5,P3\nE6,P4\n"],
        ],
        "youtube-chapters-cuts": [
            ["chapters.txt", """00:00 Welcome
00:30 Setup
00:50 Demonstration
01:05 Break
01:20 Results
01:32 Closing
"""],
            ["edits.txt", """Original duration 01:40 (100 seconds)
Cut original seconds [20, 30) and [60, 80).
Each cut removes its start and keeps its end.
"""],
            ["expected-draft.txt", """00:00 Welcome
00:20 Setup
00:40 Demonstration
00:50 Results
01:02 Closing
"""],
            ["expected-review.txt", """Edited duration 01:10 (70 seconds).
Hold Break at original 01:05. It falls inside the second cut.
Closing runs for 8 seconds, below the 10-second minimum.
Do not label this draft ready to publish.
"""],
        ],
    }
