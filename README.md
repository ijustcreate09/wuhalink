To install and run **wuhalink** on your laptop, follow these step-by-step instructions. Since you are new to this, we will start from scratch by installing the required tools first.

---

## Step 1: Install Node.js

Your laptop needs a tool called **Node.js** to run the application's code.

1. Go to the official website: [nodejs.org](https://nodejs.org/)
2. Download the **LTS (Long Term Support)** version recommended for most users.
3. Open the downloaded file and follow the installation wizard prompts (you can click "Next" on everything using the default settings).

---

## Step 2: Download the Project Files

Next, you need to get the files from this repository onto your computer.

1. Scroll to the top of this GitHub page and click the green **Code** button.
2. Click **Download ZIP**.
3. Once downloaded, open your *Downloads* folder, right-click the zip file, and choose **Extract All...** to unpack the files into a normal folder.

---

## Step 3: Open the Terminal / Command Prompt

You will need to run a few commands to start the app.

* **On Windows:** Open the Start menu, type `cmd`, and open **Command Prompt**.
* **On Mac:** Open Spotlight (Cmd + Space), type `Terminal`, and open it.

Now, you need to navigate to your extracted folder. Type `cd ` (with a space after it), then drag and drop your extracted folder directly from your file explorer into the terminal window, and press **Enter**. It should look something like this:

```bash
cd C:\Users\YourName\Downloads\wuhalink-main

```

---

## Step 4: Install Dependencies & Run

Now that you are inside the correct folder in your terminal, run the following commands one by one:

1. **Install the project tools:**
Type this command and press **Enter** (it may take a minute to finish):
```bash
npm install

```


2. **Set up your environment configuration:**
The project requires an environment file. Find the file named `.env.example` inside your folder, rename it to exactly `.env.local`, and open it with a text editor (like Notepad). You will need to add a Gemini API key if you want its AI features to work.
3. **Start the application:**
Type this command and press **Enter**:
```bash
npm run dev

```



Once it runs, the terminal will give you a local web address (usually `http://localhost:5173` or similar). Copy and paste that address into your web browser to view and use your application!
