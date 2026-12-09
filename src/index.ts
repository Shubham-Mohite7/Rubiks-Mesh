import Rubiks from "./rubiks/index";


window.onload = () => {
    const container = document.getElementById("container");
    const orderChangeEle = document.getElementById("order-select") as HTMLSelectElement;
    const disorderEle = document.getElementById("disorder") as HTMLButtonElement;
    const restore = document.getElementById("restore") as HTMLButtonElement;
    const startButton = document.getElementById("start") as HTMLButtonElement;
    
    if (container) {
        const rubiks = new Rubiks(container);
        if (orderChangeEle) {
            orderChangeEle.value = String(rubiks.order);

            orderChangeEle.addEventListener("change", (event) => {
                const value = (event.target! as HTMLSelectElement).value;

                rubiks.setOrder(parseInt(value, 10));
            });
        }

        disorderEle.addEventListener("click", () => {
            rubiks.disorder();
        });

        restore.addEventListener("click", () => {
            const ok = window.confirm("After restoring, it cannot be undone!");

            if (ok) {
                rubiks.restore();
            }
        });

        startButton.addEventListener("click", () => {
            rubiks.startGame();
        });
    }
};
