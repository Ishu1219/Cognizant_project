

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

// Mock dependencies 
jest.mock("../services/passengerServices");
jest.mock("../api/axiosConfig", () => ({
  get:    jest.fn(),
  post:   jest.fn(),
  put:    jest.fn(),
  delete: jest.fn(),
}));

const CATEGORIES = [
  "Delay", "Overcrowding", "Unsafe Driving",
  "Vehicle Condition", "Staff Behavior", "Route Issue", "Other",
];

const NewReportModal = ({ onClose, onSubmit, submitting }) => {
  const [category,    setCategory]    = React.useState("");
  const [scheduleId,  setScheduleId]  = React.useState("");
  const [description, setDescription] = React.useState("");
  const [errors,      setErrors]      = React.useState({});

  const handleSubmit = () => {
    const e = {};
    if (!category)                                          e.category    = "Please select a category";
    if (!scheduleId || isNaN(scheduleId) || scheduleId < 1) e.scheduleId  = "Please enter a valid Schedule ID";
    if (!description || description.trim().length < 5)      e.description = "Description must be at least 5 characters";
    if (Object.keys(e).length) { setErrors(e); return; }
    onSubmit({ category, scheduleId: Number(scheduleId), description }, null);
  };

  return (
    <div>
      <select
        aria-label="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      >
        <option value="">Select category…</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      {errors.category && <div role="alert">{errors.category}</div>}

      <input
        aria-label="Schedule ID"
        type="number"
        value={scheduleId}
        onChange={(e) => setScheduleId(e.target.value)}
      />
      {errors.scheduleId && <div role="alert">{errors.scheduleId}</div>}

      <textarea
        aria-label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      {errors.description && <div role="alert">{errors.description}</div>}

      <button onClick={handleSubmit} disabled={submitting}>
        {submitting ? "Submitting…" : "Submit Report"}
      </button>
      <button onClick={onClose}>Cancel</button>
    </div>
  );
};


describe("Functionality 1 — NewReportModal form validation", () => {

  const onSubmit = jest.fn();
  const onClose  = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    render(<NewReportModal onSubmit={onSubmit} onClose={onClose} submitting={false} />);
  });

  test("TC1: Submitting empty form shows all 3 validation errors", () => {

    // Act: click submit without filling anything
    fireEvent.click(screen.getByText("Submit Report"));

    // Assert: all 3 error messages appear
    expect(screen.getByText("Please select a category")).toBeInTheDocument();
    expect(screen.getByText("Please enter a valid Schedule ID")).toBeInTheDocument();
    expect(screen.getByText("Description must be at least 5 characters")).toBeInTheDocument();

    // Assert: onSubmit was NEVER called — validation blocked it
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("TC2: Description under 5 characters shows description error only", () => {

    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "Delay" },
    });
    fireEvent.change(screen.getByLabelText("Schedule ID"), {
      target: { value: "10" },
    });

    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Bus" },   
    });

    fireEvent.click(screen.getByText("Submit Report"));

    // Assert: only description error shows
    expect(screen.getByText("Description must be at least 5 characters")).toBeInTheDocument();

    expect(screen.queryByText("Please select a category")).not.toBeInTheDocument();
    expect(screen.queryByText("Please enter a valid Schedule ID")).not.toBeInTheDocument();

    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("TC3: Valid form → onSubmit called with correct payload, no errors shown", () => {

   
    fireEvent.change(screen.getByLabelText("Category"), {
      target: { value: "Delay" },
    });
    fireEvent.change(screen.getByLabelText("Schedule ID"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Bus was 30 minutes late" },
    });

    fireEvent.click(screen.getByText("Submit Report"));

    // Assert: onSubmit called with correct shaped data
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      {
        category:    "Delay",
        scheduleId:  10,         
        description: "Bus was 30 minutes late",
      },
      null                         
    );

    // Assert: no error messages visible
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
  });
});
