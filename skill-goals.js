
window.SkillGoals = {
    render: function(skills) {
        const container = document.getElementById("skillGoals");

        if (!skills.length) {
            container.innerHTML =
                '<p class="empty-message">Add a skill to create its goal.</p>';
            return;
        }

        container.innerHTML = skills.map(skill => {
            const goal = Number(skill.goal || 100);
            const progress = Number(skill.progress || 0);
            const completed = progress >= goal;

            return `
                <div class="goal-item">
                    <strong>${this.escape(skill.name)}</strong>

                    <p>Target: ${goal}%</p>
                    <p>Current: ${progress}%</p>

                    <div class="progress-track">
                        <div class="progress-fill"
                            style="width:${Math.min(100, progress / goal * 100)}%">
                        </div>
                    </div>

                    <p>${completed ? "Goal achieved!" : "Keep progressing."}</p>

                    <button data-action="set-skill-goal"
                        data-id="${skill.id}">
                        Set Goal
                    </button>
                </div>
            `;
        }).join("");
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
