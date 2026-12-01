# Triggered Logic Analyzer

Continuously sample a four-bit word when armed and enabled. After eight earlier samples, a selected rising or falling edge fixes the window. Seven further samples complete a 16-word capture. Read indexes 0–7 are pre-trigger, index 8 is the trigger and indexes 9–15 are post-trigger.

[Interactive demo](https://thinh-2149.github.io/triggered-logic-analyzer/) · [GitHub Actions](https://github.com/Thinh-2149/triggered-logic-analyzer/actions/workflows/verify.yml)

## Block diagram

```mermaid
flowchart LR
    n0["Channel edge detector"]
    n1["Trigger controller"]
    n2["Circular capture RAM"]
    n3["Chronological read port"]
    n0 --> n1 --> n2 --> n3
```

## Signal interface

| Signal | Direction | Width | Meaning |
| --- | --- | ---: | --- |
| `clk` | Input | 1 | Rising-edge clock. |
| `rst` | Input | 1 | Synchronous active-high reset. |
| `arm` | Input | 1 | Start or restart acquisition. |
| `sample_en` | Input | 1 | Accept one input word. |
| `data_in` | Input | 4 | Four synchronous channel samples. |
| `channel` | Input | 2 | Trigger channel, latched at arm. |
| `rising` | Input | 1 | Trigger on rising (1) or falling (0) edge, latched at arm. |
| `read_index` | Input | 4 | Chronological capture index. |
| `active` | Output | 1 | Waiting for trigger or collecting the tail. |
| `triggered` | Output | 1 | Trigger observed. |
| `captured` | Output | 1 | Window complete. |
| `read_word` | Output | 4 | Frozen sample, valid when captured is high; zero during acquisition. |

All sequential state changes on the rising edge of `clk`. Assert `rst` high across a rising edge to reset the controller. Inputs are assumed synchronous in this educational design.

## Try the lab

- **Capture window.** 8 earlier + 1 trigger + 7 later.
- **Ring wraparound.** Keep the last 8 of 27 earlier samples.
- **Wrong channel.** CH1 edges leave CH0 trigger armed.

The live controls use an independent JavaScript model. Open **Recorded RTL samples** for post-edge values written by the SystemVerilog testbench. Hardware ports are hexadecimal, and the cycle counter is decimal. The sample viewer lets you choose any contiguous window from the run.

## Reproduce

On Ubuntu, install Icarus Verilog, Yosys, Node.js and Bash. From the repository root run:

```sh
bash verify.sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000`. The self-checking testbench stops on the first mismatch. The script also synthesizes the design and checks the netlist with Yosys. The **rtl-verification** Actions artifact includes `trace.vcd`, CSV and JSON samples, simulation and synthesis logs, and the synthesized JSON netlist. After deployment, a browser check opens the public page at 390 px, runs the three scenarios, checks the source link and opens the recorded samples.
