import csv
import random
import os

def generate_data(filename="hand_gestures.csv", num_samples=1000):
    labels = ["confident", "nervous", "idle"]
    os.makedirs(os.path.dirname(os.path.abspath(filename)), exist_ok=True)
    
    with open(filename, mode='w', newline='') as file:
        writer = csv.writer(file)
        
        # Header: 21 points * 3 coords (x,y,z) + label
        header = []
        for i in range(21):
            header.extend([f"x{i}", f"y{i}", f"z{i}"])
        header.append("label")
        writer.writerow(header)
        
        for _ in range(num_samples):
            # purely random float values between 0 and 1 for 63 dimensions
            # Not real hand data but serves as synthetic data
            row = [random.random() for _ in range(63)]
            label = random.choice(labels)
            row.append(label)
            writer.writerow(row)

if __name__ == "__main__":
    generate_data("dataset/hand_gestures.csv", 1000)
    print("Generated dummy synthetic data at dataset/hand_gestures.csv")
