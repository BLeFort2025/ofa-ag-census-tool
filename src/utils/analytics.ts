import { AgCensusDataset, AgScoreSlot, CharacteristicMeta, GeographyNode, UnitType } from '../types/census';

const OFA_LOGO_FULL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="367.34 136.16 239.16 66.44" role="img" aria-label="Ontario Federation of Agriculture"><path d="M533.43 142.21C534.98 142.21 535.09 145.09 535.09 146.14C535.09 147.08 534.98 150.08 533.43 150.08C531.88 150.08 531.77 147.08 531.77 146.14C531.77 145.09 531.88 142.21 533.43 142.21M533.43 152.24C535.52 152.24 537.58 150.58 537.58 146.14C537.58 141.71 535.52 140.05 533.43 140.05C531.35 140.05 529.28 141.71 529.28 146.14C529.28 150.58 531.35 152.24 533.43 152.24" fill="#1E1B1C"/><path d="M540.91 147.12C540.91 146.72 541.00 146.21 541.50 146.21C542.21 146.21 542.05 147.30 542.05 147.71L542.05 152.05L544.26 152.05L544.26 146.94C544.26 145.80 544.40 143.98 542.77 143.98C541.91 143.98 541.24 144.61 540.94 145.36L540.91 145.36L540.91 144.14L538.70 144.14L538.70 152.05L540.91 152.05L540.91 147.12" fill="#1E1B1C"/><path d="M546.19 152.05L548.40 152.05L548.40 145.96L549.31 145.96L549.31 144.14L548.40 144.14L548.40 141.94L546.19 141.94L546.19 144.14L545.42 144.14L545.42 145.96L546.19 145.96L546.19 152.05" fill="#1E1B1C"/><path d="M553.33 145.94C554.09 145.94 554.13 147.62 554.13 148.06C554.13 148.48 554.07 150.19 553.37 150.19C552.58 150.19 552.55 148.56 552.55 148.06C552.55 147.60 552.60 145.94 553.33 145.94M552.49 152.21C553.19 152.21 553.65 151.75 553.95 151.16L553.98 151.16L553.98 152.05L556.19 152.05L556.19 144.14L553.98 144.14L553.98 145.11L553.95 145.11C553.70 144.47 553.19 143.98 552.46 143.98C550.61 143.98 550.34 146.72 550.34 148.09C550.34 149.36 550.70 152.21 552.49 152.21" fill="#1E1B1C"/><path d="M559.63 148.10C559.63 146.93 559.65 145.96 561.12 145.96C561.25 145.96 561.36 145.97 561.47 145.99L561.47 143.84C560.61 143.92 560.07 144.40 559.67 145.09L559.63 145.09L559.63 144.14L557.42 144.14L557.42 152.05L559.63 152.05L559.63 148.10" fill="#1E1B1C"/><path d="M563.60 143.20C564.37 143.20 565.01 142.55 565.01 141.80C565.01 141.05 564.41 140.38 563.65 140.38C562.85 140.38 562.20 140.97 562.20 141.77C562.20 142.55 562.83 143.20 563.60 143.20" fill="#1E1B1C"/><path d="M562.50 144.14H564.71V152.05H562.50Z" fill="#1E1B1C"/><path d="M568.82 145.97C569.59 145.97 569.62 147.65 569.62 148.10C569.62 148.56 569.59 150.23 568.82 150.23C568.05 150.23 568.02 148.56 568.02 148.10C568.02 147.65 568.05 145.97 568.82 145.97M568.82 152.21C571.18 152.21 571.83 150.12 571.83 148.10C571.83 146.08 571.18 143.98 568.82 143.98C566.45 143.98 565.81 146.08 565.81 148.10C565.81 150.12 566.45 152.21 568.82 152.21" fill="#1E1B1C"/><path d="M534.42 161.37L534.42 159.17L529.70 159.17L529.70 170.99L532.04 170.99L532.04 166.08L534.18 166.08L534.18 163.89L532.04 163.89L532.04 161.37L534.42 161.37" fill="#1E1B1C"/><path d="M537.76 166.02C537.76 165.52 537.90 164.61 538.57 164.61C539.26 164.61 539.37 165.55 539.37 166.07L539.37 166.26L537.76 166.26L537.76 166.02M535.61 167.20C535.61 169.15 536.41 171.15 538.65 171.15C540.26 171.15 540.97 170.00 541.16 168.54L539.28 168.54C539.28 169.01 539.14 169.45 538.57 169.45C537.73 169.45 537.76 168.20 537.74 167.62L541.24 167.62L541.28 166.71C541.41 164.22 540.06 162.92 538.60 162.92C536.30 162.92 535.61 165.30 535.61 167.20" fill="#1E1B1C"/><path d="M544.46 166.99C544.46 166.54 544.51 164.88 545.25 164.88C546.00 164.88 546.05 166.55 546.05 166.99C546.05 167.42 545.98 169.12 545.28 169.12C544.50 169.12 544.46 167.49 544.46 166.99M545.86 170.09L545.89 170.09L545.89 170.99L548.10 170.99L548.10 158.34L545.89 158.34L545.89 164.05L545.86 164.05C545.61 163.40 545.11 162.92 544.37 162.92C542.52 162.92 542.26 165.66 542.26 167.02C542.26 168.29 542.61 171.15 544.40 171.15C545.11 171.15 545.56 170.69 545.86 170.09" fill="#1E1B1C"/><path d="M551.34 166.02C551.34 165.52 551.48 164.61 552.16 164.61C552.85 164.61 552.96 165.55 552.96 166.07L552.96 166.26L551.34 166.26L551.34 166.02M552.24 171.15C553.85 171.15 554.56 170.00 554.74 168.54L552.86 168.54C552.86 169.01 552.72 169.45 552.16 169.45C551.31 169.45 551.34 168.20 551.33 167.62L554.82 167.62L554.87 166.71C555.00 164.22 553.65 162.92 552.19 162.92C549.89 162.92 549.20 165.30 549.20 167.20C549.20 169.15 550.00 171.15 552.24 171.15" fill="#1E1B1C"/><path d="M559.68 164.89C559.81 164.89 559.92 164.91 560.03 164.92L560.03 162.78C559.16 162.86 558.63 163.34 558.22 164.03L558.19 164.03L558.19 163.07L555.98 163.07L555.98 170.99L558.19 170.99L558.19 167.04C558.19 165.86 558.21 164.89 559.68 164.89" fill="#1E1B1C"/><path d="M563.96 169.12C563.18 169.12 563.14 167.49 563.14 166.99C563.14 166.54 563.19 164.88 563.93 164.88C564.68 164.88 564.73 166.55 564.73 166.99C564.73 167.42 564.66 169.12 563.96 169.12M566.78 170.99L566.78 163.07L564.57 163.07L564.57 164.05L564.54 164.05C564.29 163.40 563.79 162.92 563.05 162.92C561.20 162.92 560.94 165.66 560.94 167.02C560.94 168.29 561.29 171.15 563.08 171.15C563.79 171.15 564.24 170.69 564.54 170.10L564.57 170.10L564.57 170.99L566.78 170.99" fill="#1E1B1C"/><path d="M568.71 170.99L570.92 170.99L570.92 164.89L571.83 164.89L571.83 163.07L570.92 163.07L570.92 160.88L568.71 160.88L568.71 163.07L567.94 163.07L567.94 164.89L568.71 164.89L568.71 170.99" fill="#1E1B1C"/><path d="M574.08 162.13C574.85 162.13 575.49 161.49 575.49 160.74C575.49 159.99 574.90 159.31 574.13 159.31C573.33 159.31 572.69 159.91 572.69 160.71C572.69 161.49 573.31 162.13 574.08 162.13" fill="#1E1B1C"/><path d="M572.99 163.07H575.20V170.99H572.99Z" fill="#1E1B1C"/><path d="M579.30 169.17C578.53 169.17 578.50 167.49 578.50 167.04C578.50 166.59 578.53 164.91 579.30 164.91C580.07 164.91 580.10 166.59 580.10 167.04C580.10 167.49 580.07 169.17 579.30 169.17M582.31 167.04C582.31 165.02 581.67 162.92 579.30 162.92C576.94 162.92 576.29 165.02 576.29 167.04C576.29 169.06 576.94 171.15 579.30 171.15C581.67 171.15 582.31 169.06 582.31 167.04" fill="#1E1B1C"/><path d="M585.63 166.05C585.63 165.66 585.73 165.14 586.23 165.14C586.93 165.14 586.78 166.24 586.78 166.65L586.78 170.99L588.99 170.99L588.99 165.88C588.99 164.74 589.13 162.92 587.50 162.92C586.64 162.92 585.96 163.54 585.66 164.30L585.63 164.30L585.63 163.07L583.42 163.07L583.42 170.99L585.63 170.99L585.63 166.05" fill="#1E1B1C"/><path d="M597.09 169.17C596.32 169.17 596.29 167.49 596.29 167.04C596.29 166.59 596.32 164.91 597.09 164.91C597.86 164.91 597.89 166.59 597.89 167.04C597.89 167.49 597.86 169.17 597.09 169.17M597.09 162.92C594.72 162.92 594.08 165.02 594.08 167.04C594.08 169.06 594.72 171.15 597.09 171.15C599.45 171.15 600.10 169.06 600.10 167.04C600.10 165.02 599.45 162.92 597.09 162.92" fill="#1E1B1C"/><path d="M604.61 160.38C604.77 160.38 604.86 160.43 605.00 160.50L605.00 158.37C604.69 158.26 604.38 158.18 604.05 158.18C602.07 158.18 601.77 159.36 601.77 160.85L601.77 163.07L600.96 163.07L600.96 164.89L601.77 164.89L601.77 170.99L603.98 170.99L603.98 164.89L605.00 164.89L605.00 163.07L603.98 163.07L603.98 161.66C603.98 161.18 603.91 160.38 604.61 160.38" fill="#1E1B1C"/><path d="M532.12 186.09L532.62 182.94L532.87 181.15L532.90 181.15L533.17 182.94L533.76 186.09L532.12 186.09M531.74 178.11L529.00 189.92L531.32 189.92L531.74 187.93L534.11 187.93L534.54 189.92L537.04 189.92L534.20 178.11L531.74 178.11" fill="#1E1B1C"/><path d="M540.75 188.06C539.95 188.06 539.92 186.43 539.92 185.93C539.92 185.47 539.97 183.81 540.72 183.81C541.47 183.81 541.50 185.49 541.50 185.93C541.50 186.35 541.45 188.06 540.75 188.06M541.39 182.97L541.36 182.97C541.11 182.34 540.58 181.85 539.84 181.85C537.96 181.85 537.71 184.71 537.71 186.09C537.71 186.96 537.84 187.98 538.23 188.76C538.57 189.44 539.12 190.08 539.93 190.08C540.70 190.08 541.06 189.52 541.36 188.94L541.39 188.94L541.39 189.94C541.39 190.61 541.53 192.10 540.55 192.10C539.92 192.10 539.78 191.48 539.75 190.97L537.79 190.97C537.90 192.78 538.76 193.86 540.64 193.86C542.57 193.86 543.60 192.93 543.60 190.61L543.60 182.01L541.39 182.01L541.39 182.97" fill="#1E1B1C"/><path d="M547.10 182.97L547.07 182.97L547.07 182.01L544.86 182.01L544.86 189.92L547.07 189.92L547.07 185.98C547.07 184.80 547.08 183.83 548.55 183.83C548.68 183.83 548.79 183.84 548.90 183.86L548.90 181.71C548.04 181.79 547.50 182.28 547.10 182.97" fill="#1E1B1C"/><path d="M551.08 178.25C550.28 178.25 549.64 178.85 549.64 179.65C549.64 180.43 550.26 181.07 551.03 181.07C551.80 181.07 552.44 180.43 552.44 179.68C552.44 178.92 551.85 178.25 551.08 178.25" fill="#1E1B1C"/><path d="M549.93 182.01H552.14V189.92H549.93Z" fill="#1E1B1C"/><path d="M553.24 186.02C553.24 187.82 553.99 190.08 556.14 190.08C556.59 190.08 557.00 189.99 557.41 189.80L557.41 187.78C557.21 187.92 556.99 188.01 556.74 188.01C555.62 188.01 555.45 186.74 555.45 185.90C555.45 185.08 555.69 183.78 556.77 183.78C557.03 183.78 557.21 183.84 557.41 184.03L557.41 182.09C557.05 181.93 556.70 181.85 556.31 181.85C554.02 181.85 553.24 184.03 553.24 186.02" fill="#1E1B1C"/><path d="M561.80 186.84C561.80 187.23 561.84 188.01 561.25 188.01C560.51 188.01 560.68 186.79 560.68 186.35L560.68 182.01L558.47 182.01L558.47 186.76C558.47 188.20 558.68 190.08 561.19 190.08C563.15 190.08 564.01 188.89 564.01 187.06L564.01 182.01L561.81 182.01L561.80 186.84" fill="#1E1B1C"/><path d="M565.26 177.28H567.47V189.92H565.26Z" fill="#1E1B1C"/><path d="M571.61 179.82L569.40 179.82L569.40 182.01L568.63 182.01L568.63 183.83L569.40 183.83L569.40 189.92L571.61 189.92L571.61 183.83L572.52 183.83L572.52 182.01L571.61 182.01L571.61 179.82" fill="#1E1B1C"/><path d="M577.01 186.84C577.01 187.23 577.06 188.01 576.46 188.01C575.73 188.01 575.90 186.79 575.90 186.35L575.90 182.01L573.69 182.01L573.69 186.76C573.69 188.20 573.89 190.08 576.40 190.08C578.36 190.08 579.22 188.89 579.22 187.06L579.22 182.01L577.03 182.01L577.01 186.84" fill="#1E1B1C"/><path d="M582.72 182.97L582.69 182.97L582.69 182.01L580.48 182.01L580.48 189.92L582.69 189.92L582.69 185.98C582.69 184.80 582.70 183.83 584.18 183.83C584.30 183.83 584.41 183.84 584.52 183.86L584.52 181.71C583.66 181.79 583.12 182.28 582.72 182.97" fill="#1E1B1C"/><path d="M589.19 185.19L587.58 185.19L587.58 184.96C587.58 184.46 587.72 183.55 588.39 183.55C589.08 183.55 589.19 184.49 589.19 185.00L589.19 185.19M588.42 181.85C586.12 181.85 585.43 184.24 585.43 186.13C585.43 188.09 586.23 190.08 588.47 190.08C590.08 190.08 590.79 188.94 590.98 187.48L589.10 187.48C589.10 187.95 588.95 188.39 588.39 188.39C587.54 188.39 587.58 187.14 587.56 186.55L591.06 186.55L591.10 185.65C591.23 183.15 589.88 181.85 588.42 181.85" fill="#1E1B1C"/><path d="M397.55 177.71C389.72 177.71 383.35 171.81 383.35 164.55C383.35 157.30 389.72 151.40 397.55 151.40C405.39 151.40 411.76 157.30 411.76 164.55C411.76 171.81 405.39 177.71 397.55 177.71M397.55 138.44C382.15 138.44 369.63 150.16 369.63 164.55C369.63 178.95 382.15 190.66 397.55 190.66C412.96 190.66 425.49 178.95 425.49 164.55C425.49 150.16 412.96 138.44 397.55 138.44" fill="#FFFFFF"/><path d="M463.85 174.74C463.86 174.71 464.54 171.67 466.01 167.89C466.50 166.65 467.80 163.85 467.84 163.76L468.09 163.28L441.21 163.28L441.21 150.18L469.07 150.18L469.07 140.65L426.02 140.65L426.02 199.77L441.21 191.27L441.21 174.99L463.80 174.99L463.85 174.74" fill="#FFFFFF"/><path d="M496.10 163.50L483.35 163.50C485.19 157.80 491.66 148.35 496.10 144.83L496.10 163.50M486.13 140.87L484.81 142.17C477.58 149.25 458.38 168.04 463.69 197.75L463.98 199.41L477.83 191.21L477.77 190.49C477.37 185.20 478.44 178.05 480.09 174.99L496.54 174.99L496.54 189.14L511.29 189.14L511.29 140.87L486.13 140.87" fill="#FFFFFF"/><path d="M427.19 197.76L427.19 141.82L467.89 141.82L467.89 149.00L440.03 149.00L440.03 164.46L467.30 164.46L463.95 173.82L440.03 173.82L440.03 190.58L427.19 197.76" fill="#D7182A"/><path d="M397.55 150.22C389.06 150.22 382.18 156.64 382.18 164.55C382.18 172.47 389.06 178.88 397.55 178.88C406.05 178.88 412.93 172.47 412.93 164.55C412.93 156.64 406.05 150.22 397.55 150.22M424.31 164.55C424.31 178.33 412.33 189.49 397.55 189.49C382.78 189.49 370.80 178.33 370.80 164.55C370.80 150.78 382.78 139.62 397.55 139.62C412.33 139.62 424.31 150.78 424.31 164.55" fill="#D7182A"/><path d="M497.28 164.67L497.28 142.69C492.38 144.87 483.07 158.25 481.82 164.67L497.28 164.67M486.61 142.04L510.12 142.04L510.12 187.97L497.71 187.97L497.71 173.82L479.43 173.82C477.36 176.86 476.16 184.92 476.60 190.58C473.77 192.32 464.84 197.54 464.84 197.54C459.40 167.07 479.97 148.62 486.61 142.04" fill="#D7182A"/><path d="M397.56 176.93C390.16 176.93 384.14 171.38 384.14 164.55C384.14 157.73 390.16 152.18 397.56 152.18C404.95 152.18 410.97 157.73 410.97 164.55C410.97 171.38 404.95 176.93 397.56 176.93M397.55 151.07C389.55 151.07 383.03 157.12 383.03 164.55C383.03 171.99 389.55 178.04 397.55 178.04C405.56 178.04 412.08 171.99 412.08 164.55C412.08 157.12 405.56 151.07 397.55 151.07" fill="#1E1B1C"/><path d="M495.32 146.54L495.32 162.72L484.46 162.72C486.42 157.68 491.45 150.26 495.32 146.54M496.43 163.83L496.43 144.17C491.91 147.39 484.64 157.89 482.90 163.83L496.43 163.83" fill="#1E1B1C"/><path d="M510.97 188.81L496.86 188.81L496.86 174.67L479.90 174.67C478.18 177.67 477.02 184.99 477.45 190.51L477.48 191.03L464.22 198.89L464.01 197.69C458.74 168.16 477.84 149.45 485.03 142.40C485.39 142.06 486.26 141.19 486.26 141.19L510.97 141.19L510.97 188.81M440.88 174.67L440.88 191.08L426.34 199.21L426.34 140.97L468.74 140.97L468.74 149.85L440.88 149.85L440.88 163.61L467.55 163.61C467.52 163.67 466.20 166.52 465.71 167.77C464.21 171.63 463.53 174.67 463.53 174.67L440.88 174.67M397.55 190.34C382.33 190.34 369.95 178.77 369.95 164.55C369.95 150.34 382.33 138.77 397.55 138.77C412.78 138.77 425.16 150.34 425.16 164.55C425.16 178.77 412.78 190.34 397.55 190.34M485.81 140.08C485.81 140.08 484.61 141.26 484.26 141.61C480.43 145.36 473.29 152.36 468.12 162.50L441.99 162.50L441.99 150.96L469.85 150.96L469.85 139.86L425.23 139.86L425.23 157.40C421.88 146.04 410.75 137.66 397.56 137.66C381.72 137.66 368.84 149.73 368.84 164.55C368.84 179.38 381.72 191.45 397.56 191.45C410.75 191.45 421.88 183.07 425.23 171.70L425.23 201.10L441.99 191.73L441.99 175.78L463.30 175.78C461.84 182.32 461.45 189.69 462.92 197.89L463.41 200.65L478.64 191.62L478.55 190.43C478.17 185.49 479.13 178.86 480.57 175.78L495.75 175.78L495.75 189.92L512.08 189.92L512.08 140.08L485.81 140.08" fill="#1E1B1C"/><path d="M516.41 186.18L515.37 186.18L515.37 185.88L517.81 185.88L517.81 186.18L516.77 186.18L516.77 189.92L516.41 189.92L516.41 186.18" fill="#1E1B1C"/><path d="M518.30 185.88L518.93 185.88L519.90 189.47L519.91 189.47L520.89 185.88L521.48 185.88L521.48 189.92L521.12 189.92L521.12 186.22L521.11 186.22L520.06 189.92L519.72 189.92L518.67 186.22L518.66 186.22L518.66 189.92L518.30 189.92L518.30 185.88" fill="#1E1B1C"/></svg>`;

const OFA_MARK_WHITE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="527.16 331.52 78.80 33.92" role="img" aria-label="Ontario Federation of Agriculture"><path d="M557.52 362.76L557.52 334.61L578.00 334.61L578.00 338.23L563.98 338.23L563.98 346.00L577.70 346.00L576.01 350.71L563.98 350.71L563.98 359.14L557.52 362.76" fill="#FFFFFF"/><path d="M542.61 338.84C538.34 338.84 534.87 342.07 534.87 346.05C534.87 350.03 538.34 353.26 542.61 353.26C546.88 353.26 550.34 350.03 550.34 346.05C550.34 342.07 546.88 338.84 542.61 338.84M556.07 346.05C556.07 352.98 550.04 358.60 542.61 358.60C535.17 358.60 529.15 352.98 529.15 346.05C529.15 339.12 535.17 333.51 542.61 333.51C550.04 333.51 556.07 339.12 556.07 346.05" fill="#FFFFFF"/><path d="M592.78 346.11L592.78 335.05C590.32 336.15 585.64 342.88 585.01 346.11L592.78 346.11M587.42 334.72L599.24 334.72L599.24 357.83L593.00 357.83L593.00 350.71L583.80 350.71C582.76 352.25 582.16 356.30 582.38 359.14C580.95 360.02 576.46 362.65 576.46 362.65C573.73 347.32 584.08 338.04 587.42 334.72" fill="#FFFFFF"/><path d="M542.61 352.28C538.89 352.28 535.86 349.48 535.86 346.05C535.86 342.62 538.89 339.83 542.61 339.83C546.33 339.83 549.36 342.62 549.36 346.05C549.36 349.48 546.33 352.28 542.61 352.28M542.61 339.27C538.58 339.27 535.30 342.31 535.30 346.05C535.30 349.79 538.58 352.84 542.61 352.84C546.64 352.84 549.92 349.79 549.92 346.05C549.92 342.31 546.64 339.27 542.61 339.27" fill="#FFFFFF"/><path d="M591.79 336.99L591.79 345.13L586.33 345.13C587.32 342.59 589.85 338.86 591.79 336.99M592.35 345.69L592.35 335.80C590.08 337.42 586.42 342.70 585.55 345.69L592.35 345.69" fill="#FFFFFF"/><path d="M599.67 358.26L592.57 358.26L592.57 351.14L584.04 351.14C583.17 352.65 582.59 356.33 582.80 359.11L582.82 359.37L576.15 363.33L576.04 362.72C573.39 347.86 583.00 338.45 586.62 334.91C586.80 334.73 587.24 334.30 587.24 334.30L599.67 334.30L599.67 358.26M564.41 351.14L564.41 359.39L557.09 363.49L557.09 334.19L578.42 334.19L578.42 338.65L564.41 338.65L564.41 345.58L577.83 345.58C577.81 345.61 577.15 347.04 576.90 347.67C576.14 349.61 575.80 351.14 575.80 351.14L564.41 351.14M542.61 359.02C534.95 359.02 528.72 353.20 528.72 346.05C528.72 338.90 534.95 333.08 542.61 333.08C550.27 333.08 556.50 338.90 556.50 346.05C556.50 353.20 550.27 359.02 542.61 359.02M587.01 333.74C587.01 333.74 586.41 334.33 586.23 334.51C584.31 336.39 580.71 339.92 578.11 345.02L564.96 345.02L564.96 339.21L578.98 339.21L578.98 333.63L556.53 333.63L556.53 342.45C554.85 336.73 549.24 332.52 542.61 332.52C534.64 332.52 528.16 338.59 528.16 346.05C528.16 353.51 534.64 359.58 542.61 359.58C549.24 359.58 554.85 355.37 556.53 349.65L556.53 364.44L564.96 359.72L564.96 351.70L575.69 351.70C574.95 354.99 574.76 358.70 575.49 362.82L575.74 364.21L583.41 359.67L583.36 359.07C583.17 356.59 583.65 353.25 584.38 351.70L592.01 351.70L592.01 358.82L600.23 358.82L600.23 333.74L587.01 333.74" fill="#FFFFFF"/><path d="M602.41 356.93L601.88 356.93L601.88 356.78L603.11 356.78L603.11 356.93L602.59 356.93L602.59 358.81L602.41 358.81L602.41 356.93" fill="#FFFFFF"/><path d="M603.36 356.78L603.67 356.78L604.16 358.59L604.17 358.59L604.66 356.78L604.96 356.78L604.96 358.81L604.78 358.81L604.78 356.95L604.77 356.95L604.24 358.81L604.07 358.81L603.54 356.95L603.54 356.95L603.54 358.81L603.36 358.81L603.36 356.78" fill="#FFFFFF"/></svg>`;

export const OFA_LOGO_FULL_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(OFA_LOGO_FULL_SVG)}`;
export const OFA_MARK_WHITE_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(OFA_MARK_WHITE_SVG)}`;

const OPERATING_YEAR_2020_CHAR_IDS = new Set([
  'rev_total_dollars',
  'exp_total_dollars',
  'avg_rev_per_farm',
  'avg_exp_per_farm',
  'avg_net_income_per_farm',
  'net_operating_margin_pct'
]);

export function is2020OperatingMetric(charId: string | null | undefined): boolean {
  return Boolean(charId && OPERATING_YEAR_2020_CHAR_IDS.has(charId));
}

export function resolveAppAssetUrl(relativePath: string): string {
  const cleanRel = relativePath.replace(/^\/+/, '');
  if (cleanRel === 'ofa-logo-full.svg') return OFA_LOGO_FULL_DATA_URI;
  if (cleanRel === 'ofa-mark-white.svg') return OFA_MARK_WHITE_DATA_URI;
  const base = ((import.meta as any).env?.BASE_URL || '/').replace(/\/+$/, '');
  return `${base}/${cleanRel}`;
}

export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const geoMapCache = new WeakMap<AgCensusDataset, Map<string, GeographyNode>>();
const charMapCache = new WeakMap<AgCensusDataset, Map<string, CharacteristicMeta>>();

export function getGeoMap(dataset: AgCensusDataset): Map<string, GeographyNode> {
  let map = geoMapCache.get(dataset);
  if (!map) {
    map = new Map(dataset.geographies.map((g) => [g.id, g]));
    geoMapCache.set(dataset, map);
  }
  return map;
}

export function getGeoById(
  dataset: AgCensusDataset,
  id: string | null | undefined
): GeographyNode | undefined {
  if (!id) return undefined;
  return getGeoMap(dataset).get(id);
}

export function getCharMap(dataset: AgCensusDataset): Map<string, CharacteristicMeta> {
  let map = charMapCache.get(dataset);
  if (!map) {
    map = new Map(dataset.characteristics.map((c) => [c.id, c]));
    charMapCache.set(dataset, map);
  }
  return map;
}

export function getCharById(
  dataset: AgCensusDataset,
  id: string | null | undefined
): CharacteristicMeta | undefined {
  if (!id) return undefined;
  return getCharMap(dataset).get(id);
}

/**
 * Formats a number with up to `maxDecimals` fractional digits while stripping
 * redundant trailing `.0` or `.00` decimals on whole/round numbers (e.g. `22.0` -> `22`, `1.50` -> `1.5`).
 */
export function formatCleanDecimal(val: number, maxDecimals = 1): string {
  if (!Number.isFinite(val)) return '0';
  const rounded = Number(val.toFixed(maxDecimals));
  if (Object.is(rounded, -0) || rounded === 0) return '0';
  return String(rounded);
}

export function formatCleanPct(
  val: number | null | undefined,
  maxDecimals = 1,
  signed = false
): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const rounded = Number(val.toFixed(maxDecimals));
  if (Object.is(rounded, -0) || rounded === 0) return '0%';
  const prefix = signed && rounded > 0 ? '+' : '';
  return `${prefix}${rounded}%`;
}

/**
 * Translates verbose Census / NAICS / SGC classification strings into concise `2–4` word
 * plain-English visual labels with zero lookup codes (`[1111]`, `NAICS`, `CD`, `CCS`).
 */
const PLAIN_VISUAL_LABEL_MAP: Record<string, string> = {
  'Oilseed & Grain (Total)': 'Grain & Oilseed',
  'Oilseed & Grain Farming': 'Grain & Oilseed',
  'Cattle Ranching & Farming (Total)': 'Cattle & Calves',
  'Cattle': 'Cattle & Calves',
  'Dairy Cattle & Milk Production': 'Dairy',
  'Dairy Cattle & Milk': 'Dairy',
  'Beef Cattle Ranching & Feedlots': 'Beef & Feedlots',
  'Beef Cattle & Feedlots': 'Beef & Feedlots',
  'Hog & Pig Farming': 'Hogs & Pigs',
  'Poultry & Egg Production': 'Poultry & Eggs',
  'Sheep & Goat Farming': 'Sheep & Goats',
  'Fruit & Tree Nut Farming': 'Fruit & Tree Nuts',
  'Vegetable & Melon Farming': 'Vegetables & Melons',
  'Greenhouse, Nursery & Floriculture': 'Greenhouse & Nursery',
  'Other Crop Farming (Hay/Maple/Misc)': 'Hay, Maple & Other Crops',
  'Other Crop Farming (Hay/Maple)': 'Hay & Maple Crops',
  'Other Crop Farming': 'Hay & Specialty Crops',
  'Other Animal Production (Equine/Bees/Mixed)': 'Equine, Bees & Mixed',
  'Other Animal Production': 'Equine, Bees & Mixed',
  'Soybean Farming': 'Soybeans',
  'Oilseed (except Soybean) Farming': 'Canola & Other Oilseeds',
  'Corn Farming': 'Grain Corn',
  'Wheat Farming': 'Wheat',
  'Dry Pea & Bean Farming': 'Dry Peas & Beans',
  'Other Grain Farming': 'Barley, Oats & Mixed Grain',
  'Potato Farming': 'Potatoes',
  'Hay Farming': 'Hay & Forage',
  'Maple Syrup & Products Production': 'Maple Syrup',
  'Chicken Egg Production': 'Chicken Eggs',
  'Broiler & Meat-Type Chicken Production': 'Broiler Chickens',
  'Turkey Production': 'Turkeys',
  'Apiculture (Honeybees)': 'Honeybees',
  'Horse & Other Equine Production': 'Horses & Equine',
  'Sole Proprietorship': 'Sole Proprietorship',
  'Partnership (No Written Agreement)': 'Informal Partnership',
  'Partnership (Written Agreement)': 'Written Partnership',
  'Family Corporation': 'Family Corporation',
  'Non-Family Corporation': 'Non-Family Corporation',
  'Automated Guidance Steering (Auto-Steer)': 'Auto-Steer GPS',
  'Auto-Steer Guidance Systems': 'Auto-Steer GPS',
  'GIS Mapping (Geographic Info Systems)': 'GIS Field Mapping',
  'Variable-Rate Input Application': 'Variable-Rate Inputs',
  'Drones / UAVs': 'Agricultural Drones',
  'Slow-Release / Stabilized Fertilizer': 'Stabilized Fertilizer',
  'Automated Environmental Barn Controls': 'Automated Barn Controls',
  'Automated Animal Feeding': 'Automated Feeding',
  'No-Till / Zero-Till Seeding': 'No-Till Seeding',
  'Tillage Retaining Most Residue (Conservation)': 'Conservation Tillage',
  'Tillage Incorporating Most Residue (Conventional)': 'Conventional Tillage'
};

export function formatVisualLabel(raw: string | null | undefined): string {
  if (!raw) return '';
  // Strip bracketed lookup codes like [1111], [112110], [32-10-...] and NAICS/CD/CCS jargon
  const cleaned = raw
    .replace(/\s*\[[0-9A-Za-z.-]+\]/g, '')
    .replace(/\bNAICS\s*/gi, '')
    .replace(/\s*\(4-Digit\s*[^)]*\)/gi, '')
    .replace(/\s*\(6-Digit\s*[^)]*\)/gi, '')
    .replace(/\s*\(Total\)/gi, '')
    .replace(/\s*\((?:Acres|Head|Birds|Farms|Colonies|Sq\.\s*Ft\.|Dollars|\$)\)/gi, '')
    .replace(/^Receipts:\s*/i, '')
    .replace(/^(?:Structure|Succession|Tech|BMP|Marketing|Energy):\s*/i, '')
    .trim();

  if (PLAIN_VISUAL_LABEL_MAP[cleaned]) {
    return PLAIN_VISUAL_LABEL_MAP[cleaned];
  }
  if (PLAIN_VISUAL_LABEL_MAP[raw.trim()]) {
    return PLAIN_VISUAL_LABEL_MAP[raw.trim()];
  }
  return cleaned
    .replace(/,\s*including feedlots/gi, ' & Feedlots')
    .replace(/ranching and farming/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function cleanCategoryLabel(raw: string): string {
  return raw
    .replace(/^\d+\.\s*/, '')
    .replace(/\s*\(NAICS\)/gi, '')
    .trim();
}

export function cleanSubTopicLabel(raw: string): string {
  return raw
    .replace(/Major Farm Types\s*\(4-Digit NAICS\)/gi, 'Primary Farm Specializations')
    .replace(/Detailed Farm Types\s*\(6-Digit NAICS\)/gi, 'Detailed Commodity Specializations')
    .replace(/\s*\(NAICS\)/gi, '')
    .trim();
}

export function cleanGeoLevelLabel(level: string): string {
  switch (level) {
    case 'Counties / Census Divisions (CD)':
      return 'Counties & Districts';
    case 'Townships / Subdivisions (CCS)':
      return 'Townships & Municipalities';
    case 'Census Agricultural Regions (CAR)':
      return 'Agricultural Regions';
    case 'Provinces & Territories':
      return 'Provinces';
    default:
      return level;
  }
}

export function formatMetricValue(val: number | null | undefined, unit: UnitType, compact = false, status?: string | null): string {
  if (val === null || val === undefined || Number.isNaN(val)) {
    if (status === 'x') return 'Withheld (x)';
    if (status === 'F') return 'Withheld (F)';
    if (status === 'NA') return '—';
    return 'N/A';
  }

  const sign = val < 0 ? '-' : '';
  const absVal = Math.abs(val);

  if (unit === 'DOLLARS') {
    if (compact) {
      if (absVal >= 999_950_000) {
        const bDec = absVal >= 10_000_000_000 ? 1 : 2;
        return `${sign}$${formatCleanDecimal(absVal / 1_000_000_000, bDec)}B`;
      }
      if (absVal >= 999_950) return `${sign}$${formatCleanDecimal(absVal / 1_000_000, 1)}M`;
      if (absVal >= 10_000) return `${sign}$${formatCleanDecimal(absVal / 1_000, 1)}K`;
    }
    return `${sign}$${Math.round(absVal).toLocaleString('en-CA')}`;
  }

  if (unit === 'PERCENT') {
    return `${formatCleanDecimal(val, 1)}%`;
  }

  if (unit === 'AGE') {
    return `${formatCleanDecimal(val, 1)} yrs`;
  }

  if (compact) {
    if (absVal >= 999_950) return `${sign}${formatCleanDecimal(absVal / 1_000_000, 2)}M`;
    if (absVal >= 10_000) return `${sign}${formatCleanDecimal(absVal / 1_000, 1)}K`;
  }

  if (Number.isInteger(val)) {
    return val.toLocaleString('en-CA');
  }
  const rounded1 = Number(val.toFixed(1));
  if (Number.isInteger(rounded1)) {
    return rounded1.toLocaleString('en-CA');
  }
  return rounded1.toLocaleString('en-CA', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatDelta(
  pctChange: number | null | undefined,
  unit?: UnitType
): { text: string; isPositive: boolean; isNeutral: boolean } {
  if (pctChange === null || pctChange === undefined || Number.isNaN(pctChange)) {
    return { text: '—', isPositive: false, isNeutral: true };
  }
  const rounded = Number(pctChange.toFixed(1));
  const isZero = Math.abs(rounded) < 0.05;
  const sign = rounded > 0 && !isZero ? '+' : '';
  const suffix = unit === 'PERCENT' ? ' pts' : '%';
  return {
    text: `${sign}${isZero ? '0' : formatCleanDecimal(rounded, 1)}${suffix}`,
    isPositive: rounded > 0 && !isZero,
    isNeutral: isZero
  };
}

export interface EnrichedObservation {
  val2021: number | null;
  val2016: number | null;
  status: string | null;
  pctChange: number | null;
  baseVal2021: number | null;
  pctOfBase: number | null;
  pctOfBase2016: number | null;
}

export function getObservation(
  dataset: AgCensusDataset,
  geoId: string,
  charMeta: CharacteristicMeta
): EnrichedObservation {
  const geoMap = dataset.values[geoId] || {};
  const raw = geoMap[charMeta.id];
  const val2021 = raw && typeof raw[0] === 'number' ? raw[0] : null;
  const val2016 = raw && raw.length > 1 && typeof raw[1] === 'number' ? raw[1] : null;
  // Lossless status decoding matching 06_build_ag_census_dataset.py:
  // - explicit raw[2] ('x', 'F', 'E', 'NA') takes precedence
  // - omitted key or [null, v16] without raw[2] encodes StatCan 'F' ("too unreliable to be published")
  const status =
    val2021 === null
      ? ((raw && typeof raw[2] === 'string' ? raw[2] : 'F') as string)
      : null;

  let pctChange: number | null = null;
  if (val2021 !== null && val2016 !== null) {
    if (charMeta.unit === 'PERCENT') {
      pctChange = Number((val2021 - val2016).toFixed(1));
    } else if (val2016 > 0) {
      pctChange = Number((((val2021 - val2016) / val2016) * 100).toFixed(1));
    }
  }

  let baseVal2021: number | null = null;
  let pctOfBase: number | null = null;
  let pctOfBase2016: number | null = null;

  if (charMeta.baseId) {
    const baseRaw = geoMap[charMeta.baseId];
    baseVal2021 = baseRaw && typeof baseRaw[0] === 'number' ? baseRaw[0] : null;
    const baseVal2016 = baseRaw && baseRaw.length > 1 && typeof baseRaw[1] === 'number' ? baseRaw[1] : null;
    if (val2021 !== null && baseVal2021 !== null && baseVal2021 > 0) {
      pctOfBase = Number(((val2021 / baseVal2021) * 100).toFixed(2));
    }
    if (val2016 !== null && baseVal2016 !== null && baseVal2016 > 0) {
      pctOfBase2016 = Number(((val2016 / baseVal2016) * 100).toFixed(2));
    }
  } else if (charMeta.unit === 'PERCENT' && val2021 !== null) {
    pctOfBase = val2021;
    pctOfBase2016 = val2016;
  }

  return {
    val2021,
    val2016,
    status,
    pctChange,
    baseVal2021,
    pctOfBase,
    pctOfBase2016
  };
}

export function getRawNumber(
  dataset: AgCensusDataset,
  geoId: string,
  charId: string,
  idx: 0 | 1 = 0
): number | null {
  const arr = dataset.values[geoId]?.[charId];
  if (!arr || arr.length <= idx) return null;
  const v = arr[idx];
  return typeof v === 'number' ? v : null;
}

// Haversine distance in km between two WGS84 coordinates
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function getNearbyGeographies(
  dataset: AgCensusDataset,
  targetGeo: GeographyNode,
  limit = 12
): Array<{ geo: GeographyNode; distanceKm: number; farms: number | null; areaAcres: number | null }> {
  const peers = dataset.geographies.filter(
    (g) => g.level === targetGeo.level && g.id !== targetGeo.id
  );
  const withDist = peers.map((g) => {
    const distanceKm = haversineKm(targetGeo.lat, targetGeo.lon, g.lat, g.lon);
    const farms = getRawNumber(dataset, g.id, 'total_farms', 0);
    const areaAcres = getRawNumber(dataset, g.id, 'land_total_acres', 0);
    return { geo: g, distanceKm, farms, areaAcres };
  });
  withDist.sort((a, b) => a.distanceKm - b.distanceKm);
  return withDist.slice(0, limit);
}

// Quintile calculation matching MTM Drilldown & Ranker (P0, P20, P40, P60, P80, P100)
export function computeQuintileBreaks(values: number[]): [number, number, number, number, number, number] {
  const clean = values.filter((v) => v !== null && !Number.isNaN(v)).sort((a, b) => a - b);
  if (clean.length === 0) return [0, 0, 0, 0, 0, 0];
  const quantile = (p: number) => {
    const idx = (clean.length - 1) * p;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    const w = idx - lo;
    return clean[lo] * (1 - w) + clean[hi] * w;
  };
  return [
    clean[0],
    quantile(0.2),
    quantile(0.4),
    quantile(0.6),
    quantile(0.8),
    clean[clean.length - 1]
  ];
}

export const MTM_PALETTES = {
  // OFA Brand-aligned sequential ramp: muted slate/Bluewood context -> OFA Crimson (#D7182A) focal peak
  standard: ['#E2E8F0', '#BAC8D3', '#7893A4', '#334B58', '#D7182A'],
  // Colorblind-safe sequential ramp progressing from Light (Lowest) -> Deep Indigo (Highest)
  accessible: ['#E2F0CB', '#7FCDBB', '#1D91C0', '#225EA8', '#1B1F6B'],
  agscore: {
    band0_50: '#94A3B8',   // Muted Slate (<50)
    band50_70: '#ECA842',  // OFA Tulip Tree (50-70)
    band70_90: '#334B58',  // OFA Pickled Bluewood (70-90)
    band90_100: '#D7182A'  // OFA Crimson Spotlight (90-100)
  }
};

/**
 * Empirical Statistics Canada / Municipal anchor city & region subtitles for numbered
 * Census Divisions ("Division No. X") and numbered Census Agricultural Regions ("CAR X")
 * across Newfoundland & Labrador, PEI, Nova Scotia, New Brunswick, Manitoba, Saskatchewan, and Alberta.
 */
export const NUMBERED_GEO_HUMAN_LABELS: Record<string, string> = {
  // Newfoundland and Labrador CDs (10)
  '2021A00031001': "Division No. 1 (Avalon / St. John's)",
  '2021A00031002': 'Division No. 2 (Burin Peninsula)',
  '2021A00031003': 'Division No. 3 (South Coast)',
  '2021A00031004': "Division No. 4 (St. George's / Codroy Valley)",
  '2021A00031005': 'Division No. 5 (Humber / Corner Brook / Deer Lake)',
  '2021A00031006': 'Division No. 6 (Central / Grand Falls-Windsor)',
  '2021A00031007': 'Division No. 7 (Bonavista / Clarenville)',
  '2021A00031008': 'Division No. 8 (Notre Dame Bay / Lewisporte)',
  '2021A00031009': 'Division No. 9 (Northern Peninsula)',
  '2021A00031010': 'Division No. 10 (Labrador / Happy Valley-Goose Bay)',
  '2021A00031011': 'Division No. 11 (Nunatsiavut / North Labrador)',

  // Manitoba CDs (46)
  '2021A00034601': 'Division No. 1 (Eastern MB / Lac du Bonnet)',
  '2021A00034602': 'Division No. 2 (Steinbach / Hanover / Southeast)',
  '2021A00034603': 'Division No. 3 (Winkler / Morden / Morris)',
  '2021A00034604': 'Division No. 4 (Pembina / Louise / Pilot Mound)',
  '2021A00034605': 'Division No. 5 (Killarney / Boissevain / Southwest)',
  '2021A00034606': 'Division No. 6 (Virden / Pipestone)',
  '2021A00034607': 'Division No. 7 (Brandon / Souris / Carberry)',
  '2021A00034608': 'Division No. 8 (Gladstone / Treherne / Central)',
  '2021A00034609': 'Division No. 9 (Portage la Prairie)',
  '2021A00034610': 'Division No. 10 (Macdonald / Cartier)',
  '2021A00034611': 'Division No. 11 (Winnipeg / Headingley)',
  '2021A00034612': 'Division No. 12 (Beausejour / Springfield)',
  '2021A00034613': 'Division No. 13 (Selkirk / St. Andrews)',
  '2021A00034614': 'Division No. 14 (Stonewall / Rockwood / Woodlands)',
  '2021A00034615': 'Division No. 15 (Minnedosa / Neepawa / Yellowhead)',
  '2021A00034616': 'Division No. 16 (Russell / Roblin / Rossburn)',
  '2021A00034617': 'Division No. 17 (Dauphin / Ste. Rose / Parkland)',
  '2021A00034618': 'Division No. 18 (Interlake / Gimli / Arborg)',
  '2021A00034619': 'Division No. 19 (Northeast Interlake)',
  '2021A00034620': 'Division No. 20 (Swan River Valley)',
  '2021A00034621': 'Division No. 21 (The Pas / Flin Flon)',
  '2021A00034622': 'Division No. 22 (Thompson / North Central)',
  '2021A00034623': 'Division No. 23 (Churchill / Northern MB)',

  // Saskatchewan CDs (47)
  '2021A00034701': 'Division No. 1 (Estevan / Carlyle / Southeast)',
  '2021A00034702': 'Division No. 2 (Weyburn / Radville)',
  '2021A00034703': 'Division No. 3 (Assiniboia / Gravelbourg)',
  '2021A00034704': 'Division No. 4 (Maple Creek / Shaunavon)',
  '2021A00034705': 'Division No. 5 (Melville / Moosomin)',
  '2021A00034706': 'Division No. 6 (Regina / Indian Head / Lumsden)',
  '2021A00034707': 'Division No. 7 (Moose Jaw / Outlook)',
  '2021A00034708': 'Division No. 8 (Swift Current / Gull Lake)',
  '2021A00034709': 'Division No. 9 (Yorkton / Canora / Kamsack)',
  '2021A00034710': 'Division No. 10 (Wynyard / Foam Lake / Watrous)',
  '2021A00034711': 'Division No. 11 (Saskatoon / Outlook North)',
  '2021A00034712': 'Division No. 12 (Rosetown / Biggar)',
  '2021A00034713': 'Division No. 13 (Kindersley / Kerrobert)',
  '2021A00034714': 'Division No. 14 (Melfort / Tisdale / Nipawin)',
  '2021A00034715': 'Division No. 15 (Prince Albert / Humboldt)',
  '2021A00034716': 'Division No. 16 (North Battleford / Blaine Lake)',
  '2021A00034717': 'Division No. 17 (Lloydminster / Meadow Lake)',
  '2021A00034718': 'Division No. 18 (Northern Saskatchewan)',

  // Alberta CDs (48)
  '2021A00034801': 'Division No. 1 (Medicine Hat / Cypress / Forty Mile)',
  '2021A00034802': 'Division No. 2 (Lethbridge / Taber / Brooks)',
  '2021A00034803': 'Division No. 3 (Pincher Creek / Cardston / Claresholm)',
  '2021A00034804': 'Division No. 4 (Hanna / Oyen / Special Areas)',
  '2021A00034805': 'Division No. 5 (Strathmore / Drumheller / Vulcan)',
  '2021A00034806': 'Division No. 6 (Calgary / Rocky View / Foothills)',
  '2021A00034807': 'Division No. 7 (Stettler / Wainwright / Provost)',
  '2021A00034808': 'Division No. 8 (Red Deer / Lacombe / Ponoka)',
  '2021A00034809': 'Division No. 9 (Rocky Mountain House / Clearwater)',
  '2021A00034810': 'Division No. 10 (Camrose / Vermilion / Lloydminster)',
  '2021A00034811': 'Division No. 11 (Edmonton / Leduc / Wetaskiwin / Parkland)',
  '2021A00034812': 'Division No. 12 (St. Paul / Bonnyville / Smoky Lake)',
  '2021A00034813': 'Division No. 13 (Westlock / Barrhead / Athabasca)',
  '2021A00034814': 'Division No. 14 (Edson / Hinton / Yellowhead)',
  '2021A00034815': 'Division No. 15 (Canmore / Banff / Ranchland)',
  '2021A00034816': 'Division No. 16 (Fort McMurray / Wood Buffalo)',
  '2021A00034817': 'Division No. 17 (Mackenzie / High Level / Slave Lake)',
  '2021A00034818': 'Division No. 18 (Greenview / Valleyview)',
  '2021A00034819': 'Division No. 19 (Grande Prairie / Peace River)',

  // Numbered CARs (Agricultural Regions)
  '2021S05011001': "CAR 1 (Avalon / St. John's)",
  '2021S05011002': 'CAR 2 (Central / Gander / Grand Falls)',
  '2021S05011003': 'CAR 3 (Western NL & Labrador)',
  '2021S05011101': 'CAR 1 (Kings County / Eastern PEI)',
  '2021S05011102': 'CAR 2 (Queens County / Central PEI)',
  '2021S05011103': 'CAR 3 (Prince County / Western PEI)',
  '2021S05011201': 'CAR 1 (Southern Nova Scotia)',
  '2021S05011202': 'CAR 2 (Annapolis Valley / Western NS)',
  '2021S05011203': 'CAR 3 (Central / Truro / Halifax)',
  '2021S05011204': 'CAR 4 (Northern / Antigonish / Pictou)',
  '2021S05011205': 'CAR 5 (Cape Breton Island)',
  '2021S05011301': 'CAR 1 (Upper St. John River Valley / Northwest NB)',
  '2021S05011302': 'CAR 2 (Fredericton / Southwest NB)',
  '2021S05011303': 'CAR 3 (Moncton / Southeast NB)',
  '2021S05011304': 'CAR 4 (Miramichi / Northeast NB)',
  '2021S05014601': 'CAR 1 (Southwest MB / Boissevain / Killarney)',
  '2021S05014602': 'CAR 2 (Brandon / Virden / Souris)',
  '2021S05014603': 'CAR 3 (Minnedosa / Neepawa / Shoal Lake)',
  '2021S05014604': 'CAR 4 (Russell / Roblin / Riding Mountain)',
  '2021S05014605': 'CAR 5 (Swan River Valley)',
  '2021S05014606': 'CAR 6 (Dauphin / Ste. Rose / Parkland)',
  '2021S05014607': 'CAR 7 (Portage la Prairie / Central Plains)',
  '2021S05014608': 'CAR 8 (Winkler / Morden / Pembina Valley)',
  '2021S05014609': 'CAR 9 (Steinbach / Southeast / Red River)',
  '2021S05014610': 'CAR 10 (Eastern MB / Lac du Bonnet)',
  '2021S05014611': 'CAR 11 (South Interlake / Stonewall / Selkirk)',
  '2021S05014612': 'CAR 12 (North Interlake / Gimli / Arborg)',
  '2021S05014701': 'CAR 1 (Southeast SK / Estevan / Yorkton)',
  '2021S05014702': 'CAR 2 (Regina / Weyburn Plains)',
  '2021S05014703': 'CAR 3 (Southwest SK / Swift Current / Moose Jaw)',
  '2021S05014704': 'CAR 4 (West Central SK / Saskatoon / Kindersley)',
  '2021S05014705': 'CAR 5 (Northeast SK / Melfort / Tisdale)',
  '2021S05014706': 'CAR 6 (Northwest SK / Prince Albert / Battlefords)',
  '2021S05014707': 'CAR 7 (Northern Saskatchewan)',
  '2021S05014810': 'CAR 1 (Southeast AB / Medicine Hat / Special Areas)',
  '2021S05014820': 'CAR 2 (South Central AB / Lethbridge / Taber / Strathmore)',
  '2021S05014830': 'CAR 3 (Southwest Foothills / Calgary / Pincher Creek)',
  '2021S05014840': 'CAR 4A (East Central AB / Stettler / Wainwright)',
  '2021S05014841': 'CAR 4B (Northeast Central AB / Camrose / Vermilion)',
  '2021S05014850': 'CAR 5 (Central AB / Red Deer / Edmonton / Leduc)',
  '2021S05014860': 'CAR 6 (North Central AB / Westlock / St. Paul / Athabasca)',
  '2021S05014870': 'CAR 7 (Peace River Region / Grande Prairie / Mackenzie)'
};

export function enrichNumberedGeographyNames(geographies: GeographyNode[]): void {
  for (const g of geographies) {
    const label = NUMBERED_GEO_HUMAN_LABELS[g.dguid];
    if (label) {
      g.cleanName = label;
      g.name = `${label} (${g.level === 'Counties / Census Divisions (CD)' ? 'CD' : 'CAR'})`;
    }
  }
}

export function getQuintileColor(
  val: number | null,
  breaks: [number, number, number, number, number, number],
  palette: 'standard' | 'accessible' = 'standard'
): string {
  if (val === null || Number.isNaN(val)) return '#CBD5E1';
  const colors = MTM_PALETTES[palette];
  if (val <= breaks[1]) return colors[0];
  if (val <= breaks[2]) return colors[1];
  if (val <= breaks[3]) return colors[2];
  if (val <= breaks[4]) return colors[3];
  return colors[4];
}

// Standard Normal CDF approximation (Abramowitz & Stegun) matching Excel/DAX NORM.S.DIST(z, TRUE)
export function normSDist(z: number): number {
  if (z < -8) return 0;
  if (z > 8) return 1;
  const b1 = 0.31938153;
  const b2 = -0.356563782;
  const b3 = 1.781477937;
  const b4 = -1.821255978;
  const b5 = 1.330274429;
  const p = 0.2316419;
  const c = 0.39894228;

  if (z >= 0.0) {
    const t = 1.0 / (1.0 + p * z);
    return 1.0 - c * Math.exp((-z * z) / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  } else {
    const t = 1.0 / (1.0 - p * z);
    return c * Math.exp((-z * z) / 2.0) * t * (t * (t * (t * (t * b5 + b4) + b3) + b2) + b1);
  }
}

export interface AgScoreRow {
  geo: GeographyNode;
  totalFarms: number;
  farmGrowthPct: number | null;
  avgRevPerFarm: number | null;
  landValuePerAcre: number | null;
  compositeScore: number;
  slotMetrics: Array<{
    slotIndex: number;
    rawVal: number | null;
    pctOrVal: number | null;
    zScore: number;
    percentile: number;
  }>;
}

export function computeAgScoreRanking(
  dataset: AgCensusDataset,
  candidateGeos: GeographyNode[],
  slots: AgScoreSlot[],
  minFarms: number,
  maxFarms: number,
  minFarmGrowthPct: number,
  minAvgRev: number,
  maxAvgRev: number
): AgScoreRow[] {
  const charMap = getCharMap(dataset);
  const activeSlots = slots.filter((s) => s.characteristicId && s.weight > 0);

  // Step 1: Filter candidate geographies by global pre-filters and slot % range filters
  const filteredGeos = candidateGeos.filter((g) => {
    const farms21 = getRawNumber(dataset, g.id, 'total_farms', 0);
    if (farms21 === null || farms21 < minFarms || farms21 > maxFarms) return false;

    const farms16 = getRawNumber(dataset, g.id, 'total_farms', 1);
    const growth =
      farms21 !== null && farms16 !== null && farms16 > 0
        ? ((farms21 - farms16) / farms16) * 100
        : null;
    if (minFarmGrowthPct > -100 && (growth === null || growth < minFarmGrowthPct)) return false;

    const avgRev = getRawNumber(dataset, g.id, 'avg_rev_per_farm', 0);
    if (avgRev === null) {
      if (minAvgRev > 0) return false;
    } else if (avgRev < minAvgRev || avgRev > maxAvgRev) {
      return false;
    }

    // Check slot % filters when characteristic has a percentage.
    // Note: when s.maxPct >= 100 (default ceiling), allow valid StatCan shares >100%
    // (e.g., owned acres > total operated acres when farmers lease land out).
    for (const s of activeSlots) {
      const cMeta = charMap.get(s.characteristicId);
      if (!cMeta) continue;
      const obs = getObservation(dataset, g.id, cMeta);
      const checkPct = obs.pctOfBase !== null ? obs.pctOfBase : null;
      if (checkPct !== null) {
        if (checkPct < s.minPct || (s.maxPct < 100 && checkPct > s.maxPct)) return false;
      } else if (obs.val2021 === null) {
        return false;
      }
    }
    return true;
  });

  if (filteredGeos.length === 0) return [];

  // Step 2: Compute Mean and StdDev across filteredGeos for each active slot (matching MTM Avg Pct 1..4 & StdDev Pct 1..4)
  const slotStats = new Map<number, { mean: number; stdDev: number }>();
  for (const s of activeSlots) {
    const cMeta = charMap.get(s.characteristicId);
    if (!cMeta) continue;
    const vals: number[] = [];
    for (const g of filteredGeos) {
      const obs = getObservation(dataset, g.id, cMeta);
      const metric = obs.pctOfBase !== null ? obs.pctOfBase : obs.val2021;
      if (metric !== null && !Number.isNaN(metric)) {
        vals.push(metric);
      }
    }
    if (vals.length === 0) {
      slotStats.set(s.slotIndex, { mean: 0, stdDev: 1 });
    } else {
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const variance = vals.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / Math.max(1, vals.length - 1);
      const stdDev = Math.sqrt(variance) || 1;
      slotStats.set(s.slotIndex, { mean, stdDev });
    }
  }

  const totalWeight = activeSlots.reduce((acc, s) => acc + s.weight, 0) || 1;

  // Step 3: Score each geography
  const rows: AgScoreRow[] = filteredGeos.map((g) => {
    const farms21 = getRawNumber(dataset, g.id, 'total_farms', 0) ?? 0;
    const farms16 = getRawNumber(dataset, g.id, 'total_farms', 1);
    const farmGrowthPct =
      farms16 !== null && farms16 > 0 ? Number((((farms21 - farms16) / farms16) * 100).toFixed(1)) : null;
    const avgRevPerFarm = getRawNumber(dataset, g.id, 'avg_rev_per_farm', 0);
    const landValuePerAcre = getRawNumber(dataset, g.id, 'land_bldg_value_per_acre', 0);

    let weightedSum = 0;
    const slotMetrics = slots.map((s) => {
      const cMeta = charMap.get(s.characteristicId);
      if (!cMeta || s.weight <= 0) {
        return { slotIndex: s.slotIndex, rawVal: null, pctOrVal: null, zScore: 0, percentile: 50 };
      }
      const obs = getObservation(dataset, g.id, cMeta);
      const metric = obs.pctOfBase !== null ? obs.pctOfBase : obs.val2021;
      const st = slotStats.get(s.slotIndex) || { mean: 0, stdDev: 1 };
      let z = metric !== null ? (metric - st.mean) / st.stdDev : 0;
      if (s.invert) z = -z;
      const percentile = Number((normSDist(z) * 100).toFixed(1));
      weightedSum += percentile * s.weight;
      return {
        slotIndex: s.slotIndex,
        rawVal: obs.val2021,
        pctOrVal: metric,
        zScore: Number(z.toFixed(2)),
        percentile
      };
    });

    const compositeScore = activeSlots.length > 0 ? Number((weightedSum / totalWeight).toFixed(1)) : 50.0;

    return {
      geo: g,
      totalFarms: farms21,
      farmGrowthPct,
      avgRevPerFarm,
      landValuePerAcre,
      compositeScore,
      slotMetrics
    };
  });

  rows.sort((a, b) => b.compositeScore - a.compositeScore);
  return rows;
}

export interface AgScoreExclusionSummary {
  totalCandidates: number;
  scoredCount: number;
  excludedMinMaxFarms: number;
  excludedWithheldSlots: number;
  excludedOtherFilters: number;
}

export function computeAgScoreExclusionSummary(
  dataset: AgCensusDataset,
  candidateGeos: GeographyNode[],
  slots: AgScoreSlot[],
  minFarms: number,
  maxFarms: number,
  minFarmGrowthPct: number,
  minAvgRev: number,
  maxAvgRev: number
): AgScoreExclusionSummary {
  const charMap = getCharMap(dataset);
  const activeSlots = slots.filter((s) => s.characteristicId && s.weight > 0);
  let excludedMinMaxFarms = 0;
  let excludedWithheldSlots = 0;
  let excludedOtherFilters = 0;
  let scoredCount = 0;

  for (const g of candidateGeos) {
    const farms21 = getRawNumber(dataset, g.id, 'total_farms', 0);
    if (farms21 === null || farms21 < minFarms || farms21 > maxFarms) {
      excludedMinMaxFarms++;
      continue;
    }

    const farms16 = getRawNumber(dataset, g.id, 'total_farms', 1);
    const growth =
      farms21 !== null && farms16 !== null && farms16 > 0
        ? ((farms21 - farms16) / farms16) * 100
        : null;
    if (minFarmGrowthPct > -100 && (growth === null || growth < minFarmGrowthPct)) {
      excludedOtherFilters++;
      continue;
    }

    const avgRev = getRawNumber(dataset, g.id, 'avg_rev_per_farm', 0);
    if (avgRev === null) {
      if (minAvgRev > 0) {
        excludedWithheldSlots++;
        continue;
      }
    } else if (avgRev < minAvgRev || avgRev > maxAvgRev) {
      excludedOtherFilters++;
      continue;
    }

    let slotReason: 'none' | 'withheld' | 'range' = 'none';
    for (const s of activeSlots) {
      const cMeta = charMap.get(s.characteristicId);
      if (!cMeta) continue;
      const obs = getObservation(dataset, g.id, cMeta);
      const checkPct = obs.pctOfBase !== null ? obs.pctOfBase : null;
      if (checkPct !== null) {
        if (checkPct < s.minPct || (s.maxPct < 100 && checkPct > s.maxPct)) {
          slotReason = 'range';
          break;
        }
      } else if (obs.val2021 === null) {
        slotReason = 'withheld';
        break;
      }
    }

    if (slotReason === 'withheld') {
      excludedWithheldSlots++;
    } else if (slotReason === 'range') {
      excludedOtherFilters++;
    } else {
      scoredCount++;
    }
  }

  return {
    totalCandidates: candidateGeos.length,
    scoredCount,
    excludedMinMaxFarms,
    excludedWithheldSlots,
    excludedOtherFilters
  };
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const escapeCsvCell = (cell: string | number | null | undefined): string => {
    if (cell === null || cell === undefined) return '';
    const s = String(cell);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(','))
  ];
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Far-northern unorganized wilderness CDs with < 20 farms total that stretch to 60°N–63°N.
 * Excluded from national agricultural belt views so tiny sample sizes don't distort national maps.
 */
export const FAR_NORTH_WILDERNESS_DGUIDS = new Set<string>([
  '2021A00031010', // Labrador (10 farms)
  '2021A00031011', // Nunatsiavut (0 farms)
  '2021A00032497', // Sept-Rivières--Caniapiscau (18 farms)
  '2021A00032498', // Minganie--Le Golfe-du-Saint-Laurent (6 farms)
  '2021A00032499', // Nord-du-Québec (6 farms)
  '2021A00034619', // Division No. 19, MB
  '2021A00034621', // Division No. 21, MB
  '2021A00034622', // Division No. 22, MB (2 farms)
  '2021A00034623', // Division No. 23, MB (0 farms)
  '2021A00034718', // Division No. 18, Northern SK (19 farms)
  '2021A00034816', // Division No. 16, Wood Buffalo, AB (1 farm)
  '2021A00035957', // Stikine, BC (1 farm)
  '2021A00035959'  // Northern Rockies, BC (10 farms)
]);

export function clipGeoJsonFeatureToAgBelt(feature: any, isAllCanada: boolean): any {
  if (!isAllCanada || !feature?.geometry) return feature;
  // Smooth C0-continuous latitude ceiling across Canada's agricultural ecumene
  // (eliminates the 5.6° vertical cliff at 95°W on the Manitoba–Ontario border).
  const maxLatForLon = (lon: number) => {
    if (lon <= -116) return 56.8; // BC & Northern AB Peace River
    if (lon < -112) return 56.8 - ((lon + 116) / 4) * 1.0; // Smooth ramp 56.8°N -> 55.8°N
    if (lon <= -97) return 55.8; // Prairies (AB, SK, MB)
    if (lon < -91) return 55.8 - ((lon + 97) / 6) * 5.6; // Smooth ramp 55.8°N -> 50.2°N across MB/NW-ON
    if (lon <= -80) return 50.2; // Northern Ontario agricultural belt
    if (lon < -77) return 50.2 + ((lon + 80) / 3) * 0.2; // Smooth ramp 50.2°N -> 50.4°N
    return 50.4; // Quebec & Atlantic agricultural belt
  };

  const clipRing = (ring: number[][]) =>
    ring.map(([lon, lat]) => [lon, Math.min(lat, maxLatForLon(lon))]);

  if (feature.geometry.type === 'Polygon') {
    return {
      ...feature,
      geometry: {
        ...feature.geometry,
        coordinates: feature.geometry.coordinates.map(clipRing)
      }
    };
  }
  if (feature.geometry.type === 'MultiPolygon') {
    return {
      ...feature,
      geometry: {
        ...feature.geometry,
        coordinates: feature.geometry.coordinates.map((poly: number[][][]) =>
          poly.map(clipRing)
        )
      }
    };
  }
  return feature;
}

const PROV_CODE_ABBR: Record<string, string> = {
  '10': 'NL',
  '11': 'PE',
  '12': 'NS',
  '13': 'NB',
  '24': 'QC',
  '35': 'ON',
  '46': 'MB',
  '47': 'SK',
  '48': 'AB',
  '59': 'BC',
  '60': 'YT',
  '61': 'NT',
  '62': 'NU'
};

export function formatTableGeoTitle(cleanName: string): string {
  return cleanName.replace(/^Division No\.\s*/i, 'Div. ');
}

export function formatTableGeoSubtitle(geo: GeographyNode): string {
  if (geo.ofaFederation) {
    const cleanFed = geo.ofaFederation.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return geo.provinceName && geo.provinceCode !== '35'
      ? `${geo.provinceName} • ${cleanFed}`
      : cleanFed;
  }
  if (geo.provinceName) {
    return geo.provinceName;
  }
  return geo.hierarchyPath || '';
}

export function fitCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx: number
): string {
  if (ctx.measureText(text).width <= maxWidthPx) return text;

  // If text has parenthetical cities like "Div. 10 (Wynyard / Foam Lake / Watrous)", try dropping trailing slash segments first
  const parenMatch = text.match(/^([^(]+\()([^)]+)(\).*)$/);
  if (parenMatch) {
    const [, prefix, inside, suffix] = parenMatch;
    const parts = inside.split(/\s*\/\s*/);
    while (parts.length > 1) {
      parts.pop();
      const candidate = `${prefix}${parts.join(' / ')}${suffix}`;
      if (ctx.measureText(candidate).width <= maxWidthPx) {
        return candidate;
      }
    }
  }

  let trimmed = text;
  while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidthPx) {
    trimmed = trimmed.slice(0, -1).replace(/[\s/,(-]+$/, '');
  }
  const hasOpenParen = trimmed.includes('(') && !trimmed.includes(')');
  return hasOpenParen ? `${trimmed}…)` : `${trimmed}…`;
}

export interface MapCalloutPoint {
  rank: number;
  geo: GeographyNode;
  cx: number;
  cy: number;
  valueLabel: string;
  swatchColor: string;
}

/**
 * Draws non-overlapping top-ranked callouts in the top and bottom bands of a map canvas,
 * sorted West-to-East so leader lines never cross and polygons are never covered by text boxes.
 */
export function drawNonOverlappingMapCallouts(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  callouts: MapCalloutPoint[]
): void {
  if (callouts.length === 0) return;

  const topCount = Math.min(4, Math.ceil(callouts.length / 2));
  const sortedByLatDesc = [...callouts].sort((a, b) => a.cy - b.cy);
  const topBandItems = sortedByLatDesc.slice(0, topCount).sort((a, b) => a.cx - b.cx);
  const bottomBandItems = sortedByLatDesc.slice(topCount, 8).sort((a, b) => a.cx - b.cx);

  const renderBand = (items: MapCalloutPoint[], isTop: boolean) => {
    if (items.length === 0) return;
    const cardW = Math.min(242, Math.floor((rect.w - 32 - (items.length - 1) * 10) / items.length));
    const cardH = 44;
    const totalW = items.length * cardW + (items.length - 1) * 10;
    const startX = rect.x + Math.floor((rect.w - totalW) / 2);
    const cardY = isTop ? rect.y + 12 : rect.y + rect.h - cardH - 12;

    items.forEach((item, idx) => {
      const cardX = startX + idx * (cardW + 10);
      const anchorX = Math.max(cardX + 18, Math.min(cardX + cardW - 18, item.cx));
      const anchorY = isTop ? cardY + cardH : cardY;

      // Leader line from callout card to polygon centroid
      ctx.save();
      ctx.strokeStyle = 'rgba(51, 75, 88, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.lineTo(item.cx, item.cy);
      ctx.stroke();

      // Numbered pin dot at polygon centroid (#1 in OFA Crimson, peers in Pickled Bluewood)
      ctx.fillStyle = item.rank === 1 ? '#D7182A' : '#334B58';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(item.cx, item.cy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(item.rank), item.cx, item.cy + 3.5);

      // Callout card box
      ctx.fillStyle = 'rgba(36, 54, 64, 0.95)';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 6);
      ctx.fill();
      ctx.stroke();

      // Left color accent bar inside callout card
      ctx.fillStyle = item.rank === 1 ? '#D7182A' : item.swatchColor;
      ctx.beginPath();
      ctx.roundRect(cardX + 4, cardY + 5, 5, cardH - 10, 2);
      ctx.fill();

      // Line 1: #Rank + Concise Geography Name + Province Abbr
      const provAbbr = PROV_CODE_ABBR[item.geo.provinceCode] || '';
      const shortGeo = formatTableGeoTitle(item.geo.cleanName);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11.5px Arial, sans-serif';
      ctx.textAlign = 'left';
      const titleLine = fitCanvasText(
        ctx,
        `#${item.rank} ${shortGeo}${provAbbr ? `, ${provAbbr}` : ''}`,
        cardW - 18
      );
      ctx.fillText(titleLine, cardX + 14, cardY + 18);

      // Line 2: Metric Value Label
      ctx.fillStyle = '#ECA842';
      ctx.font = 'bold 11px Arial, sans-serif';
      const valLine = fitCanvasText(ctx, item.valueLabel, cardW - 18);
      ctx.fillText(valLine, cardX + 14, cardY + 35);
      ctx.restore();
    });
  };

  renderBand(topBandItems, true);
  renderBand(bottomBandItems, false);
}

export function getWithholdingTooltip(status?: string | null): string {
  if (status === 'x') {
    return "Statistics Canada code 'x': Withheld under the Statistics Act to protect the confidentiality of individual farm operations.";
  }
  if (status === 'F') {
    return "Statistics Canada code 'F': Withheld by Statistics Canada due to small-area sample variability.";
  }
  return 'Not available for this geography.';
}

export interface EmpiricalPeerContext {
  rank: number | null;
  totalPeersInScope: number;
  unsuppressedPeersCount: number;
  scopeShortLabel: string; // e.g., "ON", "QC", "Canada"
  benchmarkGeoName: string | null; // e.g., "Ontario", "Canada"
  benchmarkVal: number | null;
  benchmarkPctOfBase: number | null;
  shareOfBenchmarkPct: number | null; // For additive totals (e.g., Huron is 7.5% of Ontario receipts)
}

/**
 * Computes 100% empirical peer ranking (same geographic level within province, or across provinces)
 * and exact published provincial/national benchmark comparison for plain-English context.
 */
export function computeEmpiricalPeerContext(
  dataset: AgCensusDataset,
  selectedGeo: GeographyNode,
  charId: string,
  options?: {
    usePctOfBase?: boolean;
    higherIsFirst?: boolean;
    isAdditiveTotal?: boolean;
  }
): EmpiricalPeerContext {
  const usePctOfBase = options?.usePctOfBase ?? false;
  const higherIsFirst = options?.higherIsFirst ?? true;
  const isAdditiveTotal = options?.isAdditiveTotal ?? false;

  const charMeta = getCharById(dataset, charId);
  if (!charMeta || selectedGeo.level === 'Country') {
    return {
      rank: null,
      totalPeersInScope: 1,
      unsuppressedPeersCount: 1,
      scopeShortLabel: 'Canada',
      benchmarkGeoName: null,
      benchmarkVal: null,
      benchmarkPctOfBase: null,
      shareOfBenchmarkPct: null
    };
  }

  const isProvincialLevel = selectedGeo.level === 'Provinces & Territories';
  const peers = dataset.geographies.filter((g) => {
    if (g.level !== selectedGeo.level) return false;
    if (isProvincialLevel) {
      return !['60', '61', '62'].includes(g.provinceCode); // 10 provinces
    }
    return (
      g.provinceCode === selectedGeo.provinceCode &&
      (g.id === selectedGeo.id || !FAR_NORTH_WILDERNESS_DGUIDS.has(g.dguid))
    );
  });

  const benchmarkGeo = isProvincialLevel
    ? dataset.geographies.find((g) => g.level === 'Country') || null
    : dataset.geographies.find(
        (g) => g.level === 'Provinces & Territories' && g.provinceCode === selectedGeo.provinceCode
      ) || null;

  const scopeShortLabel = isProvincialLevel
    ? 'Canada'
    : PROV_CODE_ABBR[selectedGeo.provinceCode] || selectedGeo.provinceName;

  const readComparableVal = (geoId: string): number | null => {
    const obs = getObservation(dataset, geoId, charMeta);
    return usePctOfBase ? obs.pctOfBase : obs.val2021;
  };

  const myVal = readComparableVal(selectedGeo.id);
  const peerVals: number[] = [];
  for (const p of peers) {
    const v = readComparableVal(p.id);
    if (v !== null && Number.isFinite(v)) {
      peerVals.push(v);
    }
  }

  let rank: number | null = null;
  if (myVal !== null && Number.isFinite(myVal) && peerVals.length >= 2) {
    const strictlyAhead = peerVals.filter((v) => (higherIsFirst ? v > myVal : v < myVal)).length;
    rank = strictlyAhead + 1;
  }

  const benchObs = benchmarkGeo ? getObservation(dataset, benchmarkGeo.id, charMeta) : null;
  const benchmarkVal = benchObs ? benchObs.val2021 : null;
  const benchmarkPctOfBase = benchObs ? benchObs.pctOfBase : null;

  const myObs = getObservation(dataset, selectedGeo.id, charMeta);
  const shareOfBenchmarkPct =
    isAdditiveTotal &&
    myObs.val2021 !== null &&
    benchmarkVal !== null &&
    benchmarkVal > 0
      ? Number(((myObs.val2021 / benchmarkVal) * 100).toFixed(1))
      : null;

  return {
    rank,
    totalPeersInScope: peers.length,
    unsuppressedPeersCount: peerVals.length,
    scopeShortLabel,
    benchmarkGeoName: benchmarkGeo ? benchmarkGeo.cleanName : null,
    benchmarkVal,
    benchmarkPctOfBase,
    shareOfBenchmarkPct
  };
}

/**
 * Finds the immediate parent County / Census Division (CD) for any Township (CCS)
 * so users viewing a suppressed township can jump 1 level up in 1 click.
 */
export function getParentCountyForTownship(
  dataset: AgCensusDataset,
  geo: GeographyNode
): GeographyNode | null {
  if (geo.level !== 'Townships / Subdivisions (CCS)') return null;
  if (geo.parentId) {
    const directParent = getGeoById(dataset, geo.parentId);
    if (directParent && directParent.level === 'Counties / Census Divisions (CD)') {
      return directParent;
    }
  }
  // Fallback via 4-digit CD prefix inside CCS id/dguid (e.g. "2021S05023547030" or "3547030" -> "2021A00033547")
  const tail7 = geo.id.slice(-7);
  if (/^\d{7}$/.test(tail7)) {
    const cd4 = tail7.slice(0, 4);
    const cdDguid = `2021A0003${cd4}`;
    const match = dataset.geographies.find(
      (g) =>
        g.level === 'Counties / Census Divisions (CD)' &&
        (g.id === cdDguid || g.dguid === cdDguid || g.id === cd4)
    );
    if (match) return match;
  }
  return null;
}
