    async function solveQuestion() {
        const question = document.getElementById("query").value;
        const answerBox = document.getElementById("answer");
        answerBox.innerHTML = "⏳ Thinking...";
        answerBox.classList.remove("hidden");

        const res = await fetch(`http://localhost:9000/solve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
        });
        const data = await res.json();
        answerBox.innerHTML = data.stepsMarkdown;
        if (window.MathJax) {
        MathJax.typesetClear();
        MathJax.typesetPromise([answerBox]);
        }
    }
    window.addEventListener("beforeunload", async () => {
    try {
        await fetch("http://localhost:9000/reset", { method: "POST" });
    }catch (err) {
        console.log("Could not reset before unload", err);
    }
    });


