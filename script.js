  let video;
let handpose;
let predictions = [];

function setup() {
  createCanvas(640, 480);
  
  video = createCapture(VIDEO);
  video.size(640, 480);
  video.hide(); 

  console.log("🚀 Loading AI...");
  
  handpose = ml5.handpose(video, aiIsReady);

  handpose.on("predict", function(results) {
    predictions = results;
  });
}

function aiIsReady() {
  console.log("✅ AI Ready!");
  document.getElementById("status").innerText = "AI Ready! Show your hand.";
}

function draw() {
  // Draw video feed
  image(video, 0, 0, 640, 480);

  if (predictions.length > 0) {
    let hand = predictions[0];
    
    // Draw green dots on hand
    for (let i = 0; i < hand.landmarks.length; i++) {
      let x = hand.landmarks[i][0];
      let y = hand.landmarks[i][1];
      fill(0, 255, 0);
      noStroke();
      ellipse(x, y, 8, 8);
    }

    // Get key landmarks
    let wrist = hand.landmarks[0];
    
    let thumbTip = hand.landmarks[4];
    let thumbKnuckle = hand.landmarks[3];
    
    let indexTip = hand.landmarks[8];
    let indexKnuckle = hand.landmarks[6];
    let indexBase = hand.landmarks[5];
    
    let middleTip = hand.landmarks[12];
    let middleKnuckle = hand.landmarks[10];
    
    let ringTip = hand.landmarks[16];
    let ringKnuckle = hand.landmarks[14];
    
    let pinkyTip = hand.landmarks[20];
    let pinkyKnuckle = hand.landmarks[18];

    // SIMPLE finger state detection
    // A finger is UP if tip is AT LEAST 40 pixels above its knuckle
    let thumbUp = (thumbKnuckle[1] - thumbTip[1]) > 40;
    let indexUp = (indexKnuckle[1] - indexTip[1]) > 40;
    let middleUp = (middleKnuckle[1] - middleTip[1]) > 40;
    let ringUp = (ringKnuckle[1] - ringTip[1]) > 40;
    let pinkyUp = (pinkyKnuckle[1] - pinkyTip[1]) > 40;

    // A finger is DOWN if tip is BELOW its knuckle
    let indexDown = indexTip[1] > indexKnuckle[1];
    let middleDown = middleTip[1] > middleKnuckle[1];
    let ringDown = ringTip[1] > ringKnuckle[1];
    let pinkyDown = pinkyTip[1] > pinkyKnuckle[1];

    // Distance measurements
    let thumbIndexDist = dist(thumbTip[0], thumbTip[1], indexTip[0], indexTip[1]);
    let indexMiddleDist = dist(indexTip[0], indexTip[1], middleTip[0], middleTip[1]);

    // Detect letter with VERY STRICT rules
    let detectedLetter = "";
    let confidence = "";

    // === BATCH 1: Very Distinct Letters ===

    // Letter A: Closed fist, ONLY thumb sticking straight up
    if (thumbUp && 
        indexDown && middleDown && ringDown && pinkyDown &&
        !indexUp && !middleUp && !ringUp && !pinkyUp) {
      detectedLetter = "A";
      confidence = "High";
    }
    
    // Letter B: Four fingers UP, thumb tucked in
    else if (indexUp && middleUp && ringUp && pinkyUp &&
             !thumbUp &&
             thumbTip[1] > thumbKnuckle[1]) {
      detectedLetter = "B";
      confidence = "High";
    }
    
    // Letter V: ONLY index and middle up, VERY STRICT
    else if (indexUp && middleUp &&
             !ringUp && !pinkyUp &&
             ringDown && pinkyDown &&
             indexMiddleDist > 25) { // Fingers must be spread apart
      detectedLetter = "V";
      confidence = "High";
    }
    
    // Letter L: ONLY index up, thumb pointing sideways
    else if (indexUp &&
             !middleUp && !ringUp && !pinkyUp &&
             middleDown && ringDown && pinkyDown) {
      
      // Check if thumb is pointing to the side (X distance is large)
      let thumbSideways = Math.abs(thumbTip[0] - indexBase[0]) > 80;
      
      if (thumbSideways) {
        detectedLetter = "L";
        confidence = "High";
      }
    }
    
    // Letter O: Thumb and index fingertips touching (circle)
    else if (thumbIndexDist < 45) {
      detectedLetter = "O";
      confidence = "High";
    }
    
    // Letter I: ONLY pinky up, all others down
    else if (pinkyUp &&
             !indexUp && !middleUp && !ringUp &&
             indexDown && middleDown && ringDown) {
      detectedLetter = "I";
      confidence = "High";
    }
    
    // Letter W: Three fingers up (index, middle, ring), pinky down
    else if (indexUp && middleUp && ringUp &&
             !pinkyUp && pinkyDown) {
      detectedLetter = "W";
      confidence = "High";
    }

    // Display result
    background(40); // Dark background
    image(video, 0, 0, 640, 480);
    
    // Redraw dots on top
    for (let i = 0; i < hand.landmarks.length; i++) {
      let x = hand.landmarks[i][0];
      let y = hand.landmarks[i][1];
      fill(0, 255, 0);
      noStroke();
      ellipse(x, y, 8, 8);
    }

    if (detectedLetter !== "") {
      // Success - Green
      fill(0, 255, 0);
      noStroke();
      rect(0, 0, 640, 120);
      
      fill(0);
      textSize(80);
      textAlign(CENTER, CENTER);
      text(detectedLetter, 320, 60);
      
    } else {
      // No detection - Show instructions
      fill(255, 255, 255, 200);
      noStroke();
      rect(0, 0, 640, 80);
      
      fill(0);
      textSize(24);
      textAlign(CENTER, CENTER);
      text("Try: A, B, V, L, O, I, W", 320, 40);
    }

    // Debug info (bottom of screen)
    fill(0, 0, 0, 150);
    rect(0, 400, 640, 80);
    fill(255);
    textSize(16);
    textAlign(LEFT);
    text("Thumb:" + thumbUp + " Index:" + indexUp + " Mid:" + middleUp + 
         " Ring:" + ringUp + " Pinky:" + pinkyUp, 10, 430);
    text("Distance T-I: " + Math.round(thumbIndexDist), 10, 455);
  }
}