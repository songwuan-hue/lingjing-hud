// Three fair six-sided dice. Verilog-2001. Single rising-edge clock.
// dieX = 0 unknown, 1..6 known, 7 invalid.
// Histogram byte 0 records sum 3, byte 15 records sum 18.
// Outcome counts are valid with done, stable until reset or next accepted start.
module dice3_counts (
    input  wire         clk,
    input  wire         rst,
    input  wire         start,
    input  wire [2:0]   die0, die1, die2,
    output reg          busy, done, error,
    output reg  [7:0]   total, n_small, n_big, n_triple,
    output reg  [127:0] sums
);
    reg [2:0] a, b, c;
    reg free_a, free_b, free_c;
    wire last_a = !free_a || (a == 3'd6);
    wire last_b = !free_b || (b == 3'd6);
    wire last_c = !free_c || (c == 3'd6);
    wire [4:0] points = {2'b0, a} + {2'b0, b} + {2'b0, c};
    wire same = (a == b) && (b == c);
    wire invalid = (die0 == 7) || (die1 == 7) || (die2 == 7);
    integer k;
    always @(posedge clk) begin
        if (rst) begin
            {busy, done, error} <= 0;
            {free_a, free_b, free_c} <= 0;
            {a, b, c} <= 0;
            {total, n_small, n_big, n_triple} <= 0;
            sums <= 0;
        end else begin
            done <= 0;
            error <= 0;
            if (start && !busy) begin
                {total, n_small, n_big, n_triple} <= 0;
                sums <= 0;
                a <= (die0 == 0) ? 3'd1 : die0;
                b <= (die1 == 0) ? 3'd1 : die1;
                c <= (die2 == 0) ? 3'd1 : die2;
                free_a <= (die0 == 0);
                free_b <= (die1 == 0);
                free_c <= (die2 == 0);
                busy <= !invalid;
                done <= invalid;
                error <= invalid;
            end else if (busy) begin
                // One consistent ordered outcome per cycle.
                total <= total + 8'd1;
                if (same)
                    n_triple <= n_triple + 8'd1;
                else if (points <= 5'd10)
                    n_small <= n_small + 8'd1;
                else
                    n_big <= n_big + 8'd1;
                for (k = 0; k < 16; k = k + 1)
                    if (points == k + 3)
                        sums[k*8 +: 8] <= sums[k*8 +: 8] + 8'd1;

                // Increment only the unknown dice.
                if (last_a && last_b && last_c) begin
                    busy <= 0;
                    done <= 1;
                end else if (!last_c) begin
                    c <= c + 3'd1;
                end else begin
                    if (free_c) c <= 3'd1;
                    if (!last_b) begin
                        b <= b + 3'd1;
                    end else begin
                        if (free_b) b <= 3'd1;
                        a <= a + 3'd1;
                    end
                end
            end
        end
    end
endmodule
