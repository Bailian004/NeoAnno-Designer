from playwright.sync_api import sync_playwright
import time

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        # Set larger viewport
        page = browser.new_page(viewport={"width": 1920, "height": 1080})

        # 1. Navigate
        print("Navigating...")
        page.goto("http://localhost:3000/NeoAnno-Designer/")
        page.wait_for_timeout(2000)

        # 2. Select Game
        try:
            # Try finding by text "Anno 1800"
            page.locator("button").filter(has_text="Anno 1800").first.click()
            print("Selected Anno 1800")
        except:
            print("Could not select Anno 1800")
            page.screenshot(path="verification_step1.png")

        page.wait_for_timeout(1000)

        # 3. Navigate to Solver View
        # Check available buttons
        buttons = page.locator("button").all_inner_texts()
        print("Available buttons:", buttons)

        try:
            page.get_by_role("button", name="Solver").click()
            print("Clicked Solver nav")
        except:
            print("Solver nav not found")
            page.screenshot(path="verification_nav_fail.png")
            # Return early if we can't navigate to solver
            return

        page.wait_for_timeout(1000)

        # 4. Switch to Industrial Mode
        try:
            # In SolverView.tsx, it's "Industrial Mode"
            page.get_by_role("button", name="Industrial Mode").click()
            print("Switched to Industrial Mode")
        except Exception as e:
            print(f"Failed to switch to Industrial Mode: {e}")
            page.screenshot(path="verification_error.png")
            return

        page.wait_for_timeout(500)

        # 5. Click + New Chain
        try:
            page.get_by_role("button", name="+ New Chain").click()
            print("Clicked New Chain")
        except Exception as e:
            print(f"Failed to click New Chain: {e}")
            page.screenshot(path="verification_error.png")
            return

        page.wait_for_timeout(500)

        # 6. Select Timber
        try:
            # The modal shows buttons with chain names.
            page.locator("button").filter(has_text="Timber").first.click()
            print("Selected Timber chain")
        except Exception as e:
            print(f"Failed to select Timber: {e}")
            page.screenshot(path="verification_modal.png")
            return

        page.wait_for_timeout(1000)

        # 7. Interact with Palette and Canvas
        try:
            # Palette should have Sawmill
            page.locator("button").filter(has_text="Sawmill").first.click()
            print("Selected Sawmill tool")

            # Click on canvas
            canvas = page.locator("canvas")
            box = canvas.bounding_box()
            if box:
                canvas.click(position={"x": box["width"] / 2, "y": box["height"] / 2})
                print("Placed Sawmill on canvas")

            page.wait_for_timeout(500)

            # Select Lumberjack Hut
            page.locator("button").filter(has_text="Lumberjack Hut").first.click()
            canvas.click(position={"x": box["width"] / 2 + 40, "y": box["height"] / 2})
            print("Placed Lumberjack Hut")

            # Rotate
            page.keyboard.press("r")
            print("Rotated")

        except Exception as e:
            print(f"Interaction failed: {e}")

        # 8. Screenshot
        page.screenshot(path="verification.png")
        print("Screenshot saved to verification.png")

        browser.close()

if __name__ == "__main__":
    run()
