// time
const date_time = document.getElementById("date-time");


function DateTime() {
    let datePart = new Date().toLocaleDateString("en-IN",{
    weekday: "long",
    year: "numeric",
    month:"long",
    day:"numeric",
     });

   let timePart = new Date().toLocaleTimeString("en-IN",{
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/kolkata"
     });

    let dateTime = `${datePart}, ${timePart}`
    date_time.textContent = dateTime;

}
DateTime();
setInterval(DateTime,1000);

// conten
const items = document.querySelector("#items");
const amount = document.querySelector("#amount");
const selects = document.querySelector("#selects");
const date = document.querySelector("#date");
const btn = document.querySelector("button");
const totalExpense = document.querySelector("#total-expense");
const errorMessage = document.querySelector("#error-message");

let totalExpenseVal = 0;
let spend = localStorage.getItem("totalSpend")
    if(spend){
        totalExpenseVal = JSON.parse(spend);
        totalExpense.textContent = `$${totalExpenseVal}`;
    }

let ProductsList = [];

class Products{
    constructor(name,price,item,time){
        this.name = name;
        this.price = price;
        this.item = item;
        this.time = time;
        this.dlt = false;
        this.edit = false;
    }
};

btn.addEventListener("click",(event) =>{
    event.preventDefault();
    let name = items.value;
    let price = Number(amount.value);
    let item = selects.value;
    let time = date.value;
   

    if (!name || !price || !item || !time) {
        errorMessage.textContent = "Please fill all fields";
       
    }

    let object = new Products(name,price,item,time)
    ProductsList.push(object);
    console.table(ProductsList);
    localStorage.setItem("expenses",JSON.stringify(ProductsList));

    totalExpenseVal = ProductsList.reduce((sum,p) => sum + p.price,0);
    localStorage.setItem("totalSpend",JSON.stringify(totalExpenseVal));
    totalExpense.textContent = `$${totalExpenseVal}`;
    
}); 

// fiter
const searchInput = document.querySelector("#search-input");
const categoryFilter = document.querySelector(".category-filter")
const expenseList = document.querySelector("#expense-list");

let result = [];

categoryFilter.addEventListener("change", (event) => {
    let SearchName = searchInput.value.trim().toLowerCase();
    let Category = categoryFilter.value.trim().toLowerCase();

    if (Category === "all") {
        result = ProductsList;
    } else {
        result = ProductsList.filter(product => {
            return (
                product.name.toLowerCase().includes(SearchName) &&
                product.item.toLowerCase() === Category
            );
        });
    }

    expenseList.innerHTML = `
        <table border="1" cellspacing="0" cellpadding="5">
            <tr>
                <th>Name</th>
                <th>Price</th>
                <th>Category</th>
                <th>Date</th>
                <th>Delete</th>
                <th>edit</th>
            </tr>
        </table>
    `;


    const table = expenseList.querySelector("table");
    table.classList.add("tableClass");
    
    result.forEach((product) => {
        let tr = document.createElement("tr");

        let tdName = document.createElement("td");
        tdName.textContent = product.name;

        let tdPrice = document.createElement("td");
        tdPrice.textContent = product.price;

        let tdItem = document.createElement("td");
        tdItem.textContent = product.item;

        let deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";
        deleteBtn.value = product.dlt;

        let tdTime = document.createElement("td");
        tdTime.textContent = product.time;

        let editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.value = product.edit;

        let tdDelete  = document.createElement("td");
        tdDelete.appendChild(deleteBtn);

        let tdEdit = document.createElement("td");
        tdEdit.appendChild(editBtn);

        // delete 
        deleteBtn.addEventListener("click",()=>{

            tr.remove();
            
            ProductsList = ProductsList.filter(p => p !== product);
            localStorage.setItem("expenses",JSON.stringify(ProductsList));

            let dltAmt = product.price;
            if(totalExpenseVal >= dltAmt){
                totalExpenseVal -= dltAmt
            }else{
                 totalExpenseVal = 0 ;
                 errorMessage.textContent = "Not Possible";
            }

            localStorage.setItem("totalSpend",JSON.stringify(totalExpenseVal));
            totalExpense.textContent = `$${totalExpenseVal}`;

        });

        // edit 
        editBtn.addEventListener("click",()=>{

            tdName.innerHTML = `<input type="text" value="${product.name}" placeholder="${product.name}">`;

            tdPrice.innerHTML = `<input type="number" value="${product.price}" placeholder="${product.price}">`;

            tdItem.innerHTML = `<select id="select" required>
                    <option value="" disabled selected>Select category</option>
                    <option value="food">Food</option>
                    <option value="travel">Travel</option>
                    <option value="shopping">Shopping</option>
                    <option value="bills">Bills</option>
                    <option value="entertainment">Entertainment</option>
                    <option value="other">Other</option>
                </select>`;

            tdTime.innerHTML = `<input type="date" value="${product.time}">`;

            let saveBtn = document.createElement("button");
            saveBtn.textContent = "Save";
            tdEdit.innerHTML = "";
            tdEdit.appendChild(saveBtn);
            
            // save 
            saveBtn.addEventListener("click",()=>{
                 expenseList.innerHTML = "";
                 categoryFilter.value = "all";

                 product.name = tdName.querySelector("input").value;
                 product.price = Number(tdPrice.querySelector("input").value);
                 product.item = tdItem.querySelector("select").value;
                 product.time = tdTime.querySelector("input").value;

                 localStorage.setItem("expenses",JSON.stringify(ProductsList));

                  tdName.textContent = product.name;
                  tdPrice.textContent = product.price;
                  tdItem.textContent = product.item;
                  tdTime.textContent = product.time;
                  tdEdit.appendChild(editBtn);
                  tdEdit.removeChild(saveBtn);

                  totalExpenseVal = ProductsList.reduce((sum,p) => sum + p.price, 0);
                  if(totalExpenseVal < 0){
                    errorMessage.textContent = `Debt: ${totalExpenseVal}`;
                  }
        
                    localStorage.setItem("totalSpend",JSON.stringify(totalExpenseVal));
                    totalExpense.textContent = `$${totalExpenseVal}`;

            });
        });


        tr.appendChild(tdName);
        tr.appendChild(tdPrice);
        tr.appendChild(tdItem);
        tr.appendChild(tdTime);
        tr.appendChild(tdDelete);
        tr.appendChild(tdEdit);
        table.appendChild(tr);
    }); // for loop

}); // change

let storage = localStorage.getItem("expenses");
if(storage){
    ProductsList = JSON.parse(storage);
}









