`timescale 1ns/1ps
module test;
    logic clk;
    logic rst;
    logic arm;
    logic sample_en;
    logic [3:0] data_in;
    logic [1:0] channel;
    logic rising;
    logic [3:0] read_index;
    logic active;
    logic triggered;
    logic captured;
    logic [3:0] read_word;
    triggered_logic_analyzer dut(.*);
    integer csv, cycle=0, checks=0, i;
    task tick;
        begin
            #4; clk=1; #1; cycle=cycle+1;
            $fwrite(csv,"%0d,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h\n",cycle,arm,sample_en,data_in,channel,rising,read_index,active,triggered,captured,read_word);
            #4; clk=0; #1;
        end
    endtask
    task check(input logic passed, input string message);
        begin
            checks=checks+1;
            if(passed !== 1'b1) $fatal(1,"Cycle %0d: %s",cycle,message);
        end
    endtask
integer j;
task begin_capture;
    begin arm=1; tick; arm=0; end
endtask
task sample(input [3:0] word_in);
    begin sample_en=1; data_in=word_in; tick; sample_en=0; end
endtask
task window_test(input integer pre);
    integer k, expected;
    begin
        channel=0; rising=1; begin_capture;
        for(k=0;k<pre;k=k+1) sample((2*k)&14);
        check(active && !triggered,"no trigger on unrelated channels");
        sample(1); check(triggered && !captured,"trigger sample");
        for(k=1;k<=7;k=k+1) sample(k+1);
        check(captured && !active,"seven post-trigger words");
        for(k=0;k<16;k=k+1) begin
            read_index=k; #1;
            expected=k<8?((2*(pre-8+k))&14):k==8?1:k-7;
            check(read_word==expected,"chronological readback");
        end
    end
endtask
    initial begin
        $dumpfile("build/trace.vcd"); $dumpvars(0,test);
        csv=$fopen("build/samples.csv","w");
        if(!csv) $fatal(1,"Cannot open sample file");
        $fdisplay(csv,"cycle,arm,sample_en,data_in,channel,rising,read_index,active,triggered,captured,read_word");
        clk=0; rst=1; arm=0; sample_en=0; data_in=0; channel=0; rising=0; read_index=0;
        tick; rst=0;
        window_test(8); window_test(27);
        channel=1; rising=0; begin_capture;
        repeat(8) sample(2); sample(3); sample(2); check(!triggered,"wrong channel");
        sample(0); check(triggered,"selected falling edge");
        repeat(7) sample(0); check(captured,"falling-edge tail");
        $display("PASS: %0d checks, %0d clock edges",checks,cycle);
        $fclose(csv); $finish;
    end
    initial begin #1000000; $fatal(1,"Testbench timeout"); end
endmodule
