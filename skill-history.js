
window.SkillHistory = {
    record: function(skill) {
        const history = JSON.parse(
            localStorage.getItem("skillerHistory") || "[]"
        );

        history.push({
            skillId: skill.id,
            name: skill.name,
            progress: Number(skill.progress),
            date: new Date().toLocaleString()
        });

        if (history.length > 500) {
            history.splice(0, history.length - 500);
        }

        localStorage.setItem("skillerHistory", JSON.stringify(history));
    },

    render: function() {
        const container = document.getElementById("skillHistory");

        const history = JSON.parse(
            localStorage.getItem("skillerHistory") || "[]"
        ).slice().reverse();

        if (!history.length) {
            container.innerHTML =
                '<p class="empty-message">Your progress history will appear here.</p>';
            return;
        }

        container.innerHTML = history.slice(0, 50).map(item => `
            <div class="history-entry">
                <strong>${this.escape(item.name)}</strong>
                <p>Progress: ${item.progress}%</p>
                <small>${this.escape(item.date)}</small>
            </div>
        `).join("");
    },

    escape: function(value) {
        return String(value).replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
    }
};
