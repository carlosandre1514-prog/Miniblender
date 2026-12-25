// fica só com as peças pedidas em SO (expressão regular), para afinar material de perto
operador(); for (const n of PECAS) if (!SO.test(n)) remove(n);
