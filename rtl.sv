module triggered_logic_analyzer(
    input logic clk,
    input logic rst,
    input logic arm,
    input logic sample_en,
    input logic [3:0] data_in,
    input logic [1:0] channel,
    input logic rising,
    input logic [3:0] read_index,
    output logic active,
    output logic triggered,
    output logic captured,
    output logic [3:0] read_word
);
logic [3:0] capture_mem[0:15];
logic [3:0] wr, base, history_count, previous;
logic [2:0] remaining;
logic [1:0] selected;
logic polarity;
wire match_edge=(previous[selected]!=data_in[selected]) && (data_in[selected]==polarity);
wire [3:0] read_addr=base+read_index;
assign read_word=captured ? capture_mem[read_addr] : 4'b0;
always_ff @(posedge clk) begin
    if(rst || arm) begin
        wr<=0; base<=0; history_count<=0; previous<=0; remaining<=0;
        selected<=channel; polarity<=rising;
        active<=arm && !rst; triggered<=0; captured<=0;
    end else if(active && sample_en) begin
        capture_mem[wr]<=data_in;
        wr<=wr+1'b1; previous<=data_in;
        if(triggered) begin
            if(remaining==1) begin captured<=1; active<=0; end
            remaining<=remaining-1'b1;
        end else if(history_count==8 && match_edge) begin
            triggered<=1; base<=wr-4'd8; remaining<=7;
        end else if(history_count<8) history_count<=history_count+1'b1;
    end
end
endmodule
