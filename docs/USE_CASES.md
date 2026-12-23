# FitForm use cases

## Primary actor

**User** — exercises in front of a webcam, reviews local progress, and may request an AI workout plan.

## UML use-case diagram (PlantUML)

The source is in `diagrams/use-cases.puml`. Render with PlantUML to export SVG/PNG.

```plantuml
@startuml
left to right direction
actor User
rectangle FitForm {
  usecase "Access dashboard" as UC1
  usecase "Select exercise" as UC2
  usecase "Start / pause / end workout" as UC3
  usecase "Allow webcam access" as UC4
  usecase "Detect pose locally" as UC5
  usecase "Count completed repetitions" as UC6
  usecase "Receive visual / voice feedback" as UC7
  usecase "Save workout summary" as UC8
  usecase "View / delete workout history" as UC9
  usecase "View analytics" as UC10
  usecase "Generate weekly plan" as UC11
  usecase "Save / delete plan" as UC12
  usecase "Manage settings and local data" as UC13
  usecase "View help and privacy" as UC14
}
User --> UC1
User --> UC2
User --> UC3
User --> UC4
User --> UC9
User --> UC10
User --> UC11
User --> UC12
User --> UC13
User --> UC14
UC3 .> UC4 : <<include>>
UC4 .> UC5 : <<include>>
UC5 .> UC6 : <<include>>
UC6 .> UC7 : <<include>>
UC3 .> UC8 : <<include>>
@enduml
```

The AI path transmits only validated preference data to the Express proxy; no webcam media or pose
landmarks are part of the planner use case.
